// Site config — load this file next to index.html on your real server.
// Leave FORM_ENDPOINT blank to keep the contact form in preview mode.
window.SITE_CONFIG = {
  // FormSubmit.co forwards submissions straight to this inbox, no backend needed.
  // First submission triggers a one-time confirmation email to a.risos@risosenterprises.com
  // that has to be clicked before messages start arriving.
  FORM_ENDPOINT: "https://formsubmit.co/ajax/a.risos@risosenterprises.com",
  RECAPTCHA_SITE_KEY: "6LfCWzQuAAAAAIbkMkGkGABBRpQSWeKBekJPKmmr",                    // optional: reCAPTCHA v2 site key from https://www.google.com/recaptcha/admin
  HERO_VIDEO: "assets/waicorder-hero.mp4"    // looping hero clip, shown on fast/wide connections only
};
