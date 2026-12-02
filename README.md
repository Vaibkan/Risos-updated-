# Waicorder website

Single-page website for the Waicorder handheld pathogen scanner by RisosEnterprises Ltd.

- `index.html`, `config.js`, `assets/`: the public website (plain HTML, CSS and JavaScript, no build step)
- `server/send-contact.js`: small Node server for the contact form (reCAPTCHA v3 check, then Gmail API)
- `nginx/waicorder.conf`: Nginx site config (serves the site, passes `/api/send-contact` to the form server)
- `DEPLOY.md`: where each file goes on the server

Secrets go in `server/.env` on the server only. It is listed in `.gitignore` and must never be committed.
