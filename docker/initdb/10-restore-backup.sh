#!/bin/sh
set -eu

BACKUP_FILE="/restore/ferreteria_guillermo.backup"
if [ -s "$BACKUP_FILE" ]; then
  echo "Found private PostgreSQL backup. Checking its migration history..."
  if ! pg_restore -l "$BACKUP_FILE" | grep -q 'TABLE.*public flyway_schema_history'; then
    echo "ERROR: The backup has no Flyway history table. Automatic restore stopped before loading data; inspect the backup first."
    exit 1
  fi
  echo "Backup history found. Restoring into the new Docker database..."
  pg_restore --exit-on-error --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$BACKUP_FILE"
  echo "Backup restore finished. Backend Flyway will apply only the safe Docker migrations."
else
  echo "No backup found. Starting an empty schema; the Docker migration will seed only 23 products."
fi
