#!/bin/sh
# Starts the container: brings the database up to date, starts the scheduled jobs, then the website.
set -eu

# The database is a file under /data, which must be storage that outlives the container (./data in docker-compose.yml,
# the volume in fly.toml). Without it the file would land on the container's own disk, which is wiped on every
# deploy: the site would come up empty and lose whatever was written to it.
if ! grep -q " /data " /proc/mounts; then
  echo "Nothing mounted at /data. See volumes in docker-compose.yml." >&2
  exit 1
fi
mkdir -p /data/db /data/image-cache

npx tsx scripts/migrate.ts

/app/deploy/cron.sh &
exec npx next start -H 0.0.0.0 -p 3000
