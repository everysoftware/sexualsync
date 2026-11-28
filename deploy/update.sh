#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
image="${1:-}"
if [[ ! "$image" =~ ^ghcr\.io/everysoftware/sexualsync:sha-[0-9a-f]{40}$ ]]; then
  echo 'Expected ghcr.io/everysoftware/sexualsync:sha-<40-character commit>' >&2
  exit 2
fi
exec 9>.deploy.lock
flock -n 9 || { echo 'Another deployment is running' >&2; exit 3; }
compose=(docker compose --env-file .env.deploy -f compose.yml)
previous="$(sed -n 's/^SEXUALSYNC_IMAGE=//p' .env.deploy)"
# Pull before changing the running service or its recorded version.
SEXUALSYNC_IMAGE="$image" "${compose[@]}" pull sexualsync
cp -p .env.deploy .env.deploy.previous
set_image() {
  local target="$1" temporary
  temporary="$(mktemp .env.deploy.XXXXXX)"
  awk -v image="$target" 'BEGIN {done=0} /^SEXUALSYNC_IMAGE=/ {print "SEXUALSYNC_IMAGE=" image; done=1; next} {print} END {if (!done) print "SEXUALSYNC_IMAGE=" image}' .env.deploy > "$temporary"
  chmod 600 "$temporary"
  mv "$temporary" .env.deploy
}
wait_healthy() {
  local container health
  container="$("${compose[@]}" ps --all --quiet sexualsync)"
  [[ -n "$container" ]] || return 1
  for _attempt in $(seq 1 45); do
    health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container")"
    [[ "$health" = healthy ]] && return 0
    [[ "$health" = unhealthy || "$health" = exited || "$health" = dead ]] && return 1
    sleep 2
  done
  return 1
}
set_image "$image"
if "${compose[@]}" up --detach --no-deps sexualsync && wait_healthy; then
  echo "Deployed $image"
  exit 0
fi
"${compose[@]}" logs --tail 40 sexualsync >&2 || true
if [[ "$previous" =~ ^ghcr\.io/everysoftware/sexualsync:sha-[0-9a-f]{40}$ ]]; then
  set_image "$previous"
  "${compose[@]}" up --detach --no-deps sexualsync
  if wait_healthy; then echo "Rolled back to $previous" >&2; fi
fi
exit 1
