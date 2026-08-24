#!/bin/zsh

set -u

SCRIPT_DIR="${0:A:h}"
cd "$SCRIPT_DIR" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Joy Friends needs Node.js 20 or newer."
  echo "Install it from https://nodejs.org/ and run this file again."
  read -r "?Press Return to close..."
  exit 1
fi

if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "Created .env.local. Add your iFlytek MaaS API key to enable real AI Friends chat."
  open -e .env.local
  read -r "?Save .env.local, then press Return to start Joy Friends..."
fi

node server.mjs &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT INT TERM

for attempt in {1..40}; do
  if curl -fsS http://127.0.0.1:4888/ >/dev/null 2>&1; then
    open http://127.0.0.1:4888/
    echo "Joy Friends is running at http://127.0.0.1:4888/"
    echo "Keep this window open. Press Control-C to stop."
    wait "$SERVER_PID"
    exit $?
  fi
  sleep 0.1
done

echo "Joy Friends could not start. Port 4888 may already be in use."
wait "$SERVER_PID"
