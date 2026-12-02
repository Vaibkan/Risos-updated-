// server/send-contact.js
//
// Small standalone HTTP server that nginx reverse-proxies to. Sends
// contact-form messages through the Gmail API using a one-time-generated
// refresh token.
//
// Reads secrets from environment variables (see server/.env.example):
//   GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, CONTACT_TO_EMAIL
//   RECAPTCHA_SECRET_KEY (optional; reCAPTCHA v3 secret key)
//   RECAPTCHA_MIN_SCORE (optional, defaults to 0.5)
//   PORT (optional, defaults to 4000)
//
// This file does NOT read .env itself. systemd loads it with
// EnvironmentFile=/opt/waicorder/server/.env (see the command sheet), or
// run it by hand with: node --env-file=.env send-contact.js

const http = require('http');

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const PORT = process.env.PORT || 4000;
const CAPTCHA_ACTION = 'contact'; // must match CAPTCHA_ACTION in index.html
const MIN_SCORE = Number(process.env.RECAPTCHA_MIN_SCORE || 0.5);

function escapeHeader(v) {
  return String(v).replace(/[\r\n]/g, ' ').trim();
}

async function getAccessToken() {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID,
      client_secret: process.env.GMAIL_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.error || 'Could not refresh the Gmail access token.');
  return data.access_token;
}

// reCAPTCHA v3: Google returns a score from 0.0 (likely a bot) to 1.0
// (likely a human). We accept the message only if the token is real, was
// made for our "contact" action, and scores at least MIN_SCORE.
async function verifyCaptcha(token, remoteIp) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return true; // not configured — skip
  if (!token) return false;
  const res = await fetch(RECAPTCHA_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret, response: token, ...(remoteIp ? { remoteip: remoteIp } : {}) })
  });
  const data = await res.json().catch(() => ({}));
  // Logged so you can see real scores in journalctl and tune MIN_SCORE.
  console.log(`[recaptcha] success=${data.success} score=${data.score} action=${data.action} host=${data.hostname}` +
    (data['error-codes'] ? ` errors=${data['error-codes'].join(',')}` : ''));
  return data.success === true && data.action === CAPTCHA_ACTION && Number(data.score) >= MIN_SCORE;
}

function buildRawMessage({ to, from, replyTo, subject, text }) {
  const headers = [
    `To: ${escapeHeader(to)}`,
    `From: ${escapeHeader(from)}`,
    replyTo ? `Reply-To: ${escapeHeader(replyTo)}` : null,
    `Subject: ${escapeHeader(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"'
  ].filter(Boolean).join('\r\n');
  return Buffer.from(`${headers}\r\n\r\n${text}`).toString('base64url');
}

function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let chunks = '';
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > 1e6) { reject(new Error('Body too large.')); req.destroy(); return; }
      chunks += c;
    });
    req.on('end', () => resolve(chunks));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  // nginx passes the browser's path through unchanged (/api/send-contact),
  // so accept that as well as the short form.
  const path = (req.url || '').split('?')[0];
  if (req.method !== 'POST' || (path !== '/api/send-contact' && path !== '/send-contact')) {
    return sendJson(res, 404, { success: false, message: 'Not found.' });
  }

  let data;
  try {
    data = JSON.parse((await readBody(req)) || '{}');
  } catch {
    return sendJson(res, 400, { success: false, message: 'Invalid request body.' });
  }

  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim();
  const message = String(data.message || '').trim();

  if (!name || !email || !message) {
    return sendJson(res, 400, { success: false, message: 'Name, email and message are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendJson(res, 400, { success: false, message: 'Please provide a valid email address.' });
  }

  const captchaOk = await verifyCaptcha(
    data['g-recaptcha-response'],
    String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim()
  ).catch(() => false);
  if (!captchaOk) {
    return sendJson(res, 400, { success: false, message: 'Captcha verification failed. Please try again.' });
  }

  const to = process.env.CONTACT_TO_EMAIL;
  if (!to) {
    return sendJson(res, 500, { success: false, message: 'Server is not configured (missing CONTACT_TO_EMAIL).' });
  }

  try {
    const accessToken = await getAccessToken();
    const raw = buildRawMessage({
      to,
      from: to,
      replyTo: email,
      subject: `New enquiry from the Waicorder site — ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`
    });

    const gres = await fetch(SEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw })
    });
    const out = await gres.json().catch(() => ({}));
    if (!gres.ok) throw new Error(out.error?.message || 'Gmail API refused the message.');

    return sendJson(res, 200, { success: true });
  } catch (err) {
    console.error('[send-contact] failed:', err.message);
    return sendJson(res, 502, { success: false, message: err.message || 'Could not send the message.' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`send-contact listening on http://127.0.0.1:${PORT}`);
});
