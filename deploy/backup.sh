#!/usr/bin/env bash
# Consistent backup of DB + encrypted media + session key. Root/server only.
set -euo pipefail
cd /opt/sexualsync
exec 9>.deploy.lock
flock -w 60 9
backup="/var/backups/sexualsync/scheduled-$(date -u +%Y%m%dT%H%M%SZ)"
install -d -m 700 "$backup"
umask 077
container="$(docker compose --env-file .env.deploy -f compose.yml ps --quiet sexualsync)"
[[ -n "$container" ]]
trap 'docker start "$container" >/dev/null' EXIT
docker stop "$container" >/dev/null
docker exec -u postgres platform-postgres-1 sh -c 'pg_dump -U "$POSTGRES_USER" --format=custom sexualsync' > "$backup/postgres.dump"
tar -czf "$backup/data.tar.gz" -C /var/lib/docker/volumes/sexualsync_fork_data/_data .
cp -p .env.selfhost "$backup/env.selfhost"
cp -p .env.deploy "$backup/env.deploy"
cp -p compose.yml "$backup/compose.yml"
chmod 600 "$backup"/*
(cd "$backup" && sha256sum postgres.dump data.tar.gz env.selfhost > SHA256SUMS)
docker start "$container" >/dev/null
trap - EXIT
printf 'Backup completed: %s\n' "$backup"
