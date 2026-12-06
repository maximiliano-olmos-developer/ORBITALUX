#!/usr/bin/env bash
# Logical backup of the Orbital Intelligence database. Usage: DATABASE_URL=... ./backup.sh [output_dir]
# On Supabase, also enable the project's own backups (daily on paid plans; PITR is an add-on): see documentation/CREDENTIALS.md.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL}"
out="${1:-./backups}"; mkdir -p "$out"
file="$out/orbital-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
pg_dump --no-owner --no-privileges --schema=public "$DATABASE_URL" | gzip > "$file"
echo "Backup written to $file"
