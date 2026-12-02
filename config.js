// Site config — load this file next to index.html on your real server.
// Set CONTACT_ENABLED to false to keep the contact form in preview mode
// (e.g. when testing a copy of the site that has no backend running behind it).
window.SITE_CONFIG = {
  // The form POSTs to /api/send-contact, which nginx proxies to a local Node
  // process (server/send-contact.js) that sends through the Gmail API.
  // That process reads its secrets from server/.env — see server/.env.example.
  CONTACT_ENABLED: true,
  // reCAPTCHA v3 SITE key (public, safe to show). Only works on the domains
  // registered with the key, e.g. waicorder.duckdns.org. Leave "" to send
  // without a spam check. The matching SECRET key goes in server/.env only.
  RECAPTCHA_SITE_KEY: ""
};
