#!/usr/bin/env bash
# Proves a backup works: restores it into a scratch local database and decrypts
# every letter with the keys you have. A backup you haven't restored is a guess.
#   BACKUP_PASSPHRASE=... LETTER_KEYS=... npm run backup:check -- backups/capsule-....dump.gpg
set -euo pipefail
file="${1:?Give the backup file}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
local_db="${LOCAL_DATABASE_URL:-postgres://capsule:capsule@127.0.0.1:54328/capsule}"
scratch="${local_db%/*}/capsule_restore"
export PGOPTIONS="-c client_min_messages=warning"
drop() { psql -q "$local_db" -c "drop database if exists capsule_restore with (force)"; }
drop
psql -q "$local_db" -c "create database capsule_restore"
trap drop EXIT
gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 "$file" 3<<<"$BACKUP_PASSPHRASE" |
  pg_restore --clean --if-exists --no-owner --exit-on-error --dbname "$scratch"
DATABASE_URL="$scratch" npx tsx --conditions=react-server scripts/verify-letters.mts
