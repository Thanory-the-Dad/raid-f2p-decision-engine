#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVICE_NAME="raid-f2p-engine"
USER_NAME="$(whoami)"
PORT="${RAID_PORT:-8765}"

echo "=== Installing $SERVICE_NAME systemd service on Linux Mint ==="
echo "Project Dir: $PROJECT_DIR"
echo "Run User:    $USER_NAME"
echo "Port:        $PORT"

chmod +x "$PROJECT_DIR/linux-server/server.py"

# Generate a local sync token if one doesn't exist yet
TOKEN_FILE="$PROJECT_DIR/data/linux_sync_token.local.txt"
mkdir -p "$PROJECT_DIR/data"
if [ ! -f "$TOKEN_FILE" ]; then
  python3 -c "import secrets; print(secrets.token_urlsafe(24))" > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
fi
SYNC_TOKEN="$(cat "$TOKEN_FILE")"

sudo tee "/etc/systemd/system/${SERVICE_NAME}.service" >/dev/null <<EOF
[Unit]
Description=Raid F2P Daily Decision Engine Server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${USER_NAME}
WorkingDirectory=${PROJECT_DIR}
Environment=RAID_HOST=0.0.0.0
Environment=RAID_PORT=${PORT}
ExecStart=/usr/bin/python3 ${PROJECT_DIR}/linux-server/server.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now "${SERVICE_NAME}.service"
sudo systemctl status "${SERVICE_NAME}.service" --no-pager -l || true

IP_ADDR="$(hostname -I | awk '{print $1}')"
echo ""
echo "============================================================"
echo "  Raid F2P Decision Engine is LIVE on Linux Mint!"
echo "  Dashboard URL:   http://${IP_ADDR}:${PORT}/"
echo "  Sidekick HUD:    http://${IP_ADDR}:${PORT}/?hud=1"
echo "  Push Sync Token: ${SYNC_TOKEN}"
echo "  (Copy this URL + Token into data/mcp_secrets.local.json on your Windows laptop)"
echo "============================================================"
