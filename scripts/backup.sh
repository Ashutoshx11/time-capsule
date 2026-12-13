#!/usr/bin/env bash
# Takes an encrypted copy of the whole database and removes copies older than 35 days.
#   BACKUP_DATABASE_URL  direct (not pooled) connection string
#   BACKUP_PASSPHRASE    long random phrase, kept away from the server
#   BACKUP_DIR           where to put it (default: ./backups)
set -euo pipefail
: "${BACKUP_DATABASE_URL:?Set BACKUP_DATABASE_URL}" "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
dir="${BACKUP_DIR:-backups}"
umask 077
mkdir -p "$dir"
file="$dir/capsule-$(date -u +%Y%m%dT%H%M%SZ).dump.gpg"
trap 'rm -f "$file.part"' EXIT
# The dump is never written to disk unencrypted.
pg_dump --format=custom --no-owner --schema=capsule --schema=public "$BACKUP_DATABASE_URL" |
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 --pinentry-mode loopback --passphrase-fd 3 --output "$file.part" 3<<<"$BACKUP_PASSPHRASE"
mv "$file.part" "$file"
# The privacy page promises that erased letters leave our backups within 35 days.
find "$dir" -name 'capsule-*.dump.gpg' -mtime +35 -delete
echo "Saved $file ($(du -h "$file" | cut -f1))"
