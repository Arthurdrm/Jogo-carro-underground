#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8765

echo "=========================================="
echo "   SKYLINE UNDERGROUND - Edição Brian R34"
echo "=========================================="
echo "Servidor local iniciando em: http://localhost:${PORT}"
echo "Pressione Ctrl+C para encerrar o servidor."

(sleep 1 && (xdg-open "http://localhost:${PORT}" 2>/dev/null || google-chrome "http://localhost:${PORT}" 2>/dev/null || firefox "http://localhost:${PORT}" 2>/dev/null || true)) &

cd "$DIR"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
