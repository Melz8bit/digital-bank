#!/usr/bin/env bash
# Nightly Postgres dump for the production stack, run on the Pi from ~/digital-bank.
# Keeps the last 14 dumps. Example crontab line (crontab -e as pi):
#   30 3 * * * cd /home/pi/digital-bank && ./scripts/backup-db.sh >> backups/backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups
file="backups/digitalbank-$(date +%Y-%m-%d_%H%M).sql.gz"

docker compose --env-file .env.production exec -T db \
  pg_dump -U digitalbank -d digitalbank --no-owner | gzip > "$file"

# Delete all but the newest 14 dumps.
ls -1t backups/digitalbank-*.sql.gz | tail -n +15 | xargs -r rm --
echo "$(date -Is) wrote $file"

# Restore (into an empty database):
#   gunzip -c backups/<file>.sql.gz | docker compose --env-file .env.production exec -T db psql -U digitalbank -d digitalbank
