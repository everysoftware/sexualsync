#!/usr/bin/env bash
# Forced command for the dedicated CI SSH key. No arbitrary shell commands.
set -euo pipefail
command="${SSH_ORIGINAL_COMMAND:-}"
if [[ ! "$command" =~ ^deploy\ (sha-[0-9a-f]{40})$ ]]; then
  echo 'Only deploy sha-<40-character commit> is permitted' >&2
  exit 2
fi
image="ghcr.io/everysoftware/sexualsync:${BASH_REMATCH[1]}"
# The workflow supplies its short-lived package-read token over SSH stdin.
# Keep registry credentials ephemeral, including when deployment fails.
export DOCKER_CONFIG
DOCKER_CONFIG="$(mktemp -d)"
trap 'rm -rf -- "$DOCKER_CONFIG"' EXIT
IFS= read -r token
[[ -n "$token" ]] || { echo 'Missing registry token' >&2; exit 2; }
printf '%s' "$token" | docker login ghcr.io --username everysoftware --password-stdin
unset token
/opt/sexualsync/update.sh "$image" --current-main
