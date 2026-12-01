# Waicorder website: deploy files

## What's in here
| Path | Goes on the server at | Public? |
|---|---|---|
| `site/index.html` | `/var/www/waicorder/index.html` | Yes |
| `site/config.js` | `/var/www/waicorder/config.js` | Yes (public settings only, never secrets) |
| `site/assets/` | `/var/www/waicorder/assets/` | Yes |
| `nginx/waicorder.conf` | `/etc/nginx/sites-available/waicorder` | No |

The form server is NOT in this package. Use the `server/` folder from your GitHub repo
(`send-contact.js`, `package.json`, `.env.example`) and keep it in `/opt/waicorder/server`,
outside the web folder. Its `.env` holds the secrets and never goes in `/var/www`.

## Install the public files
```bash
sudo mkdir -p /var/www/waicorder
sudo cp -r site/* /var/www/waicorder/
sudo chmod -R a+rX /var/www/waicorder
```

## Before going live
- `config.js`: set `RECAPTCHA_SITE_KEY` once the site is on its real domain (v2 Checkbox key).
- `nginx/waicorder.conf`: set `server_name` to the domain and `3000` to the form server's port.
- HTTPS: `sudo certbot --nginx -d your-domain`
- Optional hero video: add `site/assets/waicorder-hero.mp4`. Without it the still image shows.

## Check after installing
- `curl -I https://your-domain/.env` must return 403 or 404, never 200.
- `curl -I https://your-domain/config.js` returns 200: that's expected, it's public.
