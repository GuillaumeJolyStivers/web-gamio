#!/bin/bash
# Installation / mise a jour du serveur de cooperation dans la VM deja preparee pour Choix Film
# (Debian 13 avec Node.js, nftables et Tailscale). Lance par deploy-vm.ps1 :
#   sudo bash ~/neant-coop-deploy/deploy/install.sh
set -euo pipefail

APP=/opt/neant-coop
SRC="$(cd "$(dirname "$0")/.." && pwd)"

if [ "$(id -u)" -ne 0 ]; then echo "A lancer avec sudo." >&2; exit 1; fi
command -v node >/dev/null || { echo "Node.js absent : preparer d'abord la VM (voir Choix Film)." >&2; exit 1; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then echo "Node.js $NODE_MAJOR trop ancien (20 minimum)." >&2; exit 1; fi

echo "==> Compte de service et fichiers dans $APP"
id neantcoop >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin neantcoop
rm -rf "$APP"
mkdir -p "$APP"
cp -r "$SRC/dist" "$SRC/node_modules" "$SRC/package.json" "$APP/"
chown -R root:root "$APP"
chmod -R u=rwX,go=rX "$APP"
mkdir -p /etc/neant-coop

echo "==> Service neant-coop"
install -m 644 "$SRC/deploy/neant-coop.service" /etc/systemd/system/neant-coop.service
systemctl daemon-reload
systemctl enable -q neant-coop
systemctl restart neant-coop

echo "==> Verification"
for _ in $(seq 1 15); do
  if curl -fsS http://127.0.0.1:8788/health >/dev/null 2>&1; then break; fi
  sleep 1
done
echo "Serveur OK : $(curl -fsS http://127.0.0.1:8788/health)"

if command -v tailscale >/dev/null && ! tailscale funnel status 2>/dev/null | grep -q '/neant'; then
  echo
  echo "Acces public pas encore ouvert. Une seule fois, dans la VM :"
  echo "  sudo tailscale funnel --bg --set-path /neant http://127.0.0.1:8788"
fi
