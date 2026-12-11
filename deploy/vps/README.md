# Deploying Mistora (mistoraperfume.com)

Production runs on the server **103.181.21.150**,
next to other sites. The host's **nginx** terminates HTTPS and proxies to the app container on
`127.0.0.1:3610`; the app's own stack (`docker-compose.yml`: Next.js `web` + Postgres `db`) never
listens publicly.

| What | Where |
|---|---|
| App directory | `/opt/aura` (`.env`, `docker-compose.yml`, `deploy.log`, `backups/`) |
| Linux user | `aura` (member of `docker`; GitHub Actions logs in as this user) |
| nginx site | `/etc/nginx/sites-available/aura` (source: `nginx-aura.conf`) |
| HTTPS | Let's Encrypt via `certbot --nginx` (auto-renews) |
| Docker volumes | `aura_pgdata`, `aura_uploads` (product photos), `aura_nextcache` |

## First-time setup (once per server)

```bash
# on the server, as root (Docker + nginx installed)
git clone https://github.com/baytecai/perfume_web.git /tmp/perfume_web
sudo bash /tmp/perfume_web/deploy/vps/setup.sh
```

The script creates the `aura` user and `/opt/aura/.env` (random DB password + auth secret + first admin
password), generates the SSH key GitHub Actions uses, installs the nginx site and **prints the three
GitHub secrets**. Add them under *GitHub → Settings → Secrets and variables → Actions*, then push to
`main` (or *Actions → CI / CD → Run workflow*). Every later push deploys automatically.

Production starts with an **empty catalogue** (`SEED_DEMO=false`). Add products, photos, spray videos
and cinematic banners in the admin panel (`https://admin.mistoraperfume.com`).

### Bulk media (optional)

Copy a `media/` folder (layout in `scripts/media.mjs`, prompts in `media/PROMPTS.md`) to `/opt/aura/media`, then:

```bash
cd /opt/aura && docker compose --profile tools run --rm -v "$PWD/media:/app/media" migrate node scripts/media.mjs import
```

## DNS (Namecheap → mistoraperfume.com → Advanced DNS)

A records `@`, `www`, `admin` → `103.181.21.150`.

## Deploys

Push to `main` → GitHub Actions lints/builds, pushes images to GHCR, then over SSH:
pull → migrate + seed → restart `web` → health check. Repo secrets:

| Secret | Value |
|---|---|
| `VPS_HOST` | `103.181.21.150` |
| `VPS_USER` | `aura` |
| `VPS_SSH_KEY` | private key whose public half is in `/home/aura/.ssh/authorized_keys` |

## First-time HTTPS (after DNS points here)

```bash
sudo certbot --nginx -d mistoraperfume.com -d www.mistoraperfume.com -d admin.mistoraperfume.com --redirect
```

## Everyday commands (`sudo -iu aura`, then `cd /opt/aura`)

| Task | Command |
|---|---|
| Status | `docker compose ps` |
| Logs | `docker compose logs -f --tail=100 web` |
| Restart | `docker compose restart web` |
| Last deploy output | `tail -100 deploy.log` |
| Backup DB | `docker compose exec -T db pg_dump -U aura -d aura --no-owner \| gzip > backups/db-$(date +%F).sql.gz` |
| Restore DB | `gunzip -c backups/db-XXXX.sql.gz \| docker compose exec -T db psql -U aura -d aura` |

## EkomX integration (Admin → EkomX)

The store sends its orders to EkomX for fulfilment (API base https://api.ekomx.com/v1) and reads orders, shipment tracking and the catalogue back from it. The token, base URL, matching rule, status rules and toggles are all managed in **Admin → EkomX**. The token is stored encrypted in the database, not in `.env`.

One-time server setup (`sudo -iu aura`, then `cd /opt/aura`):

1. Add a cron secret (skip if `grep CRON_SECRET .env` already shows one) and recreate the web container so it reads it:
   `echo "CRON_SECRET=$(openssl rand -hex 32)" >> .env && docker compose up -d web`
2. Schedule the sync every 15 minutes:
   `(crontab -l 2>/dev/null; echo '*/15 * * * * curl -sS -m 170 -X POST -H "Authorization: Bearer $(grep -E ^CRON_SECRET= /opt/aura/.env | cut -d= -f2-)" http://127.0.0.1:3610/api/cron/ekomx >> /opt/aura/ekomx-cron.log 2>&1') | crontab -`
3. Check it: run the same curl by hand; it returns `{"skipped":"not connected"}` until a token is added in the admin.

Then in **Admin → EkomX**: paste the base URL and seller token → *Verify & connect* (both scopes should show a tick), choose how EkomX's WooCommerce order id maps to our orders, and review the catalogue tab. Tokens expire after 90 days; the page warns 14 days before.

**Sending orders to EkomX** (seller key with `orders:write` and `orders:cancel`):
1. Register the store as a seller on EkomX and finish KYC. EkomX then issues keys in the seller dashboard (Developer integrations).
2. Test first: create a **sandbox key**, click *Use sandbox* on the Connection tab, paste the key, *Verify & connect*. Sandbox test SKUs from EkomX can be used on a test order.
3. Turn on **Send store orders to EkomX** and choose *After I confirm the order* (recommended) or *As soon as it is placed*. COD orders can go straight away; online orders only after payment is confirmed.
4. Every product SKU must match the SKU on EkomX; a wrong SKU shows as an error on the order page and in the sync result.
5. Prices sent to EkomX include the discount and shipping/COD fees spread over the items, so the amount EkomX collects on COD equals the store order total.
6. Go live: replace the key with a production key and click *Use production*. Cancelling a store order also cancels it on EkomX when it has not been dispatched; otherwise the order page shows why.
On each order page, **Send to EkomX** sends one order immediately; sending twice is safe (EkomX keeps one order per order number).
