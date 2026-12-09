#!/usr/bin/env bash
# One-time server bootstrap for Mistora (Ubuntu 22.04+, Docker + nginx already installed).
# Run as root:  sudo bash setup.sh
# Creates the `aura` deploy user, /opt/aura with a generated .env, an SSH key for GitHub Actions,
# and the nginx site. At the end it prints the three GitHub secrets to add.
set -euo pipefail

APP_USER=aura
APP_DIR=/opt/aura
DOMAIN=${DOMAIN:-mistoraperfume.com}
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@${DOMAIN}}

command -v docker >/dev/null || { echo "Install Docker first: https://docs.docker.com/engine/install/ubuntu/"; exit 1; }
command -v nginx >/dev/null || apt-get install -y nginx

# 1. deploy user
id "$APP_USER" >/dev/null 2>&1 || useradd -m -s /bin/bash "$APP_USER"
usermod -aG docker "$APP_USER"
mkdir -p "$APP_DIR/backups"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# 2. .env (only created once; edit it later for NVIDIA / Shiprocket / Razorpay keys)
if [ ! -f "$APP_DIR/.env" ]; then
  rand() { openssl rand -hex "$1"; }
  ADMIN_PASSWORD="Aura-$(rand 6)"
  cat > "$APP_DIR/.env" <<EOF
POSTGRES_PASSWORD=$(rand 24)
AUTH_SECRET=$(rand 32)
NEXT_PUBLIC_SITE_URL=https://${DOMAIN}
ADMIN_EMAIL=${ADMIN_EMAIL}
ADMIN_PASSWORD=${ADMIN_PASSWORD}
NVIDIA_API_KEY=
WEB_PORT=3610
CRON_SECRET=$(rand 32)
EOF
  chmod 600 "$APP_DIR/.env"
  chown "$APP_USER:$APP_USER" "$APP_DIR/.env"
  echo "First admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}   (change it after signing in)"
fi

# 3. SSH key GitHub Actions uses to log in as $APP_USER
KEY=/home/$APP_USER/.ssh/github_deploy
if [ ! -f "$KEY" ]; then
  sudo -u "$APP_USER" mkdir -p /home/$APP_USER/.ssh
  sudo -u "$APP_USER" ssh-keygen -t ed25519 -N "" -C "github-actions-aura" -f "$KEY" >/dev/null
  cat "$KEY.pub" >> /home/$APP_USER/.ssh/authorized_keys
  chown "$APP_USER:$APP_USER" /home/$APP_USER/.ssh/authorized_keys
  chmod 600 /home/$APP_USER/.ssh/authorized_keys
fi

# 4. nginx site (HTTP; run certbot afterwards for HTTPS)
SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)
if [ -f "$SCRIPT_DIR/nginx-aura.conf" ] && [ ! -f /etc/nginx/sites-available/aura ]; then
  cp "$SCRIPT_DIR/nginx-aura.conf" /etc/nginx/sites-available/aura
  ln -sf /etc/nginx/sites-available/aura /etc/nginx/sites-enabled/aura
  nginx -t && systemctl reload nginx
fi

IP=$(curl -fsS https://api.ipify.org || hostname -I | awk '{print $1}')
cat <<EOF

────────────────────────────────────────────────────────────────
Add these in GitHub → baytecai/perfume_web → Settings → Secrets and variables → Actions:

  VPS_HOST     ${IP}
  VPS_USER     ${APP_USER}
  VPS_SSH_KEY  (the whole private key below, including the BEGIN/END lines)

$(cat "$KEY")
────────────────────────────────────────────────────────────────
Then:
  1. DNS: A records @, www, admin → ${IP}
  2. HTTPS: sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} -d admin.${DOMAIN} --redirect
  3. Push to main (or re-run the workflow) → the site deploys automatically.
EOF
