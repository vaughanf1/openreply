#!/bin/bash
set -euo pipefail
umask 077
./node_modules/.bin/prisma migrate deploy
shutdown(){
  trap - TERM INT EXIT
  kill -TERM $(jobs -p) 2>/dev/null || true
  wait || true
}
trap shutdown EXIT
trap 'exit 0' TERM INT
node node_modules/next/dist/bin/next start -H 0.0.0.0 -p "$PORT" &
node --import tsx worker/dm-worker.ts &
sh scripts/cron.sh &
wait -n || true
echo "Service process exited, restarting the group" >&2
exit 1
