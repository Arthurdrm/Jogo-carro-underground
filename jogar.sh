#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"

PORT=$(python3 - <<'EOF'
import socket
for p in range(8765, 8795):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", p)) != 0:
            print(p)
            break
EOF
)
PORT="${PORT:-8765}"
APP_URL="http://127.0.0.1:${PORT}/"

echo "=================================================="
echo "   SKYLINE UNDERGROUND - Edição Brian R34"
echo "=================================================="
echo "Servidor local: ${APP_URL}"

python3 "${DIR}/tools/serve.py" "${PORT}" "${DIR}" &
SRV_PID=$!

cleanup() {
  kill "$SRV_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

for _ in $(seq 1 30); do
  if curl -sI "${APP_URL}" >/dev/null 2>&1; then
    break
  fi
  sleep 0.15
done

PROFILE_DIR="${HOME}/.config/skyline-underground-app"
mkdir -p "$PROFILE_DIR"

if command -v google-chrome >/dev/null 2>&1; then
  echo "Abrindo janela standalone no Chrome..."
  google-chrome --app="${APP_URL}" --user-data-dir="$PROFILE_DIR" --new-window --start-maximized
elif command -v chromium >/dev/null 2>&1; then
  echo "Abrindo janela standalone no Chromium..."
  chromium --app="${APP_URL}" --user-data-dir="$PROFILE_DIR" --new-window --start-maximized
else
  xdg-open "${APP_URL}" 2>/dev/null || firefox "${APP_URL}" 2>/dev/null || true
  echo "Pressione Ctrl+C para encerrar o servidor."
  wait "$SRV_PID"
fi
