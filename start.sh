#!/bin/bash
# Serves the app in the local network until Ctrl+C.   ./start.sh [port]
cd "$(dirname "$0")/app" || exit 1
PORT=${1:-8090}
IP=$(ipconfig getifaddr "$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')" 2>/dev/null)
echo "Auf diesem Rechner:  http://localhost:$PORT"
[ -n "$IP" ] && echo "Auf dem iPhone:      http://$IP:$PORT   (gleiches WLAN)"
exec python3 -m http.server "$PORT"
