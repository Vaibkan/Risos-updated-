// Site config — load this file next to index.html on your real server.
// Set CONTACT_ENABLED to false to keep the contact form in preview mode
// (e.g. when testing a copy of the site that has no backend running behind it).
window.SITE_CONFIG = {
  // The form POSTs to /api/send-contact, which nginx proxies to a local Node
  // process (server/send-contact.js) that sends through the Gmail API.
  // That process reads its secrets from server/.env — see server/.env.example.
  CONTACT_ENABLED: true,
  // Left blank for now: this key is tied to specific domains, which doesn't
  // work from a LAN IP like http://192.168.4.34/. Re-enable with a key
  // registered to your real domain once you're on Cloudflare Tunnel.
  RECAPTCHA_SITE_KEY: "",                    // optional: reCAPTCHA v2 site key from https://www.google.com/recaptcha/admin
  HERO_VIDEO: "assets/waicorder-hero.mp4"    // looping hero clip, shown on fast/wide connections only
};
