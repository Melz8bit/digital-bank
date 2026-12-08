#!/usr/bin/env bash
# Assembles release/ from an already-built checkout (CI runs this after `npm run build -w api` and
# the Expo web export). The Pi only packages this folder into images; it never builds source.
#   release/api/dist, release/api/migrations, release/api/node_modules/{bcrypt,node-gyp-build}
#   release/web/                      Expo web export (EXPO_PUBLIC_API_URL=/api)
#   release/{api,web}.Dockerfile, release/nginx.conf
set -euo pipefail
cd "$(dirname "$0")/.."

test -f api/dist/index.js || { echo "api/dist missing: run npm run build -w api" >&2; exit 1; }
test -f app/dist/index.html || { echo "app/dist missing: run the Expo web export" >&2; exit 1; }

rm -rf release
mkdir -p release/api/node_modules
cp -r api/dist release/api/dist
cp -r api/src/db/migrations release/api/migrations
# bcrypt is the only dependency kept out of the bundle (native); its package carries prebuilt
# binaries for every platform, so this copy made on x64 also works on the Pi's arm64.
cp -r node_modules/bcrypt node_modules/node-gyp-build release/api/node_modules/
cp -r app/dist release/web
cp deploy/api.Dockerfile deploy/web.Dockerfile deploy/nginx.conf release/
git rev-parse --short HEAD > release/VERSION 2>/dev/null || true

du -sh release
