#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

PYTHON_BIN="python3"
if [[ -x "/usr/local/bin/python3" ]]; then
  PYTHON_BIN="/usr/local/bin/python3"
fi

check_port() {
  local port="$1"
  local label="$2"
  if command -v lsof >/dev/null 2>&1; then
    local pids
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
    if [[ -n "$pids" ]]; then
      echo "ERROR: Port $port ($label) is already in use by PID(s): $pids"
      lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null || true
      echo "Stop the existing process first, for example:"
      echo "  kill $pids"
      return 1
    fi
  fi
  return 0
}

check_port 3001 "Khetora Express API"
check_port 8001 "Khetora Python ML Service"
check_port 5173 "Khetora Vite Dev Server"

echo "Starting Khetora ML Service on http://127.0.0.1:8001 ..."
(cd "$ROOT_DIR/ml" && "$PYTHON_BIN" app.py) &
ML_PID=$!

sleep 2

echo "Starting Khetora Express API on http://localhost:3001 ..."
(cd "$ROOT_DIR/server" && node server.js) &
API_PID=$!

echo "Starting Khetora Vite Frontend on http://localhost:5173 ..."
(cd "$ROOT_DIR" && npm run dev) &
WEB_PID=$!

trap 'kill $ML_PID $API_PID $WEB_PID 2>/dev/null || true' EXIT INT TERM
wait
