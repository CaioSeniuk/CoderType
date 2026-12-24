#!/usr/bin/env bash
# Every check of a release, on this machine. Needs Node 22, the .NET SDK, Chrome and Docker, and `npm ci` in web and server.
cd "$(dirname "$0")/.." || exit 1
logs=$(mktemp -d)
image=codertype-check:local

server() { cd server && npm test && npm run test:dotnet && npm run test:finished; }
web() { cd web && npm test && npm run build && npm run test:browser; }
image() { docker build -t "$image" . && (cd server && IMAGE=$image npm run test:image); }

server > "$logs/server.log" 2>&1 & server_pid=$!
web > "$logs/web.log" 2>&1 & web_pid=$!
image > "$logs/image.log" 2>&1 & image_pid=$!

failed=0
report() {
  if wait "$2"; then echo "ok      $1"; else echo "FAILED  $1: $logs/$1.log"; failed=1; fi
}
report server $server_pid
report web $web_pid
report image $image_pid
docker image rm "$image" > /dev/null 2>&1
exit $failed
