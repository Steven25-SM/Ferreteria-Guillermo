#!/bin/sh
set -eu

BACKUP_FILE="/restore/ferreteria_guillermo.backup"

if [ ! -s "$BACKUP_FILE" ]; then
  echo "ERROR: Required PostgreSQL backup not found or empty: $BACKUP_FILE"
  echo "Copy the definitive backup to restore/ferreteria_guillermo.backup"
  echo "before the first Docker startup. No reduced 23-product database will be created."
  exit 1
fi

echo "Found PostgreSQL backup. Checking Flyway migration history..."
if ! pg_restore -l "$BACKUP_FILE" | grep -q 'TABLE.*public flyway_schema_history'; then
  echo "ERROR: The backup does not contain public.flyway_schema_history."
  echo "Restore cancelled. Check that the correct custom-format backup was copied."
  exit 1
fi

echo "Flyway history found. Restoring the database into the new Docker volume..."
pg_restore --exit-on-error --no-owner --no-acl \
  -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$BACKUP_FILE"

echo "Database restore completed. The backend will apply the configured safe Docker migrations."
