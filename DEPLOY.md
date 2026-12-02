# Waicorder website: deploy notes

Full step-by-step commands are in the "Waicorder Test Server: Command Sheet".

## What goes where
| Repo path | Goes on the server at | Public? |
|---|---|---|
| `index.html` | `/var/www/waicorder/index.html` | Yes |
| `config.js` | `/var/www/waicorder/config.js` | Yes (public settings only, never secrets) |
| `assets/` | `/var/www/waicorder/assets/` | Yes |
| `nginx/waicorder.conf` | `/etc/nginx/sites-available/waicorder` | No |
| `server/` | stays in `/opt/waicorder/server` | No |

The form server (`server/send-contact.js`) has no packages to install; it uses Node 20's
built-in tools. Its secrets live in `server/.env` (copy `server/.env.example`, then
`chmod 600 .env`). `.env` is never committed and never goes in `/var/www`.
systemd loads it with `EnvironmentFile=/opt/waicorder/server/.env`.

## Install or update the public files
```bash
cd /opt/waicorder && git pull
sudo mkdir -p /var/www/waicorder
sudo cp -r index.html assets /var/www/waicorder/
# first install only (later copies would wipe the live site key):
sudo cp config.js /var/www/waicorder/
```

## Before going live
- `config.js` on the server: set `RECAPTCHA_SITE_KEY` to a **reCAPTCHA v3** site key
  registered for the domain, and `CONTACT_ENABLED: true`.
- `server/.env`: Gmail API values, `CONTACT_TO_EMAIL`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`.
- `nginx/waicorder.conf`: `server_name` set to the domain; the form server port is 4000.
- HTTPS: `sudo certbot --nginx -d your-domain`

## Check after installing
- `curl -I https://your-domain/.env` must return 403 or 404, never 200.
- `curl -I https://your-domain/config.js` returns 200: that's expected, it's public.
- `systemctl status waicorder-form` shows `active (running)`.
