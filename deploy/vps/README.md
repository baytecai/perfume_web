# Deploying Mistora (mistoraperfume.com)

Production runs on the shared AceCloud server **45.194.47.232** (Ubuntu 22.04, 2 vCPU, 8 GB, Noida),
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

A records `@`, `www`, `admin` → `45.194.47.232`.

## Deploys

Push to `main` → GitHub Actions lints/builds, pushes images to GHCR, then over SSH:
pull → migrate + seed → restart `web` → health check. Repo secrets:

| Secret | Value |
|---|---|
| `VPS_HOST` | `45.194.47.232` |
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
