#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8765

echo "=========================================="
echo "   SKYLINE UNDERGROUND - Edição Brian R34"
echo "=========================================="
echo "Iniciando jogo local em: http://127.0.0.1:${PORT}"
echo "Pressione Ctrl+C para encerrar."

(
  sleep 1
  if command -v google-chrome >/dev/null 2>&1; then
    google-chrome --app="http://127.0.0.1:${PORT}" --start-maximized >/dev/null 2>&1 &
  elif command -v chromium >/dev/null 2>&1; then
    chromium --app="http://127.0.0.1:${PORT}" --start-maximized >/dev/null 2>&1 &
  else
    xdg-open "http://127.0.0.1:${PORT}" 2>/dev/null || firefox "http://127.0.0.1:${PORT}" 2>/dev/null || true
  fi
) &

cd "$DIR"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
