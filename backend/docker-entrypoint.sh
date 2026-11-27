#!/bin/sh
set -eu

# Render entrega DATABASE_URL como postgresql://usuario:clave@host:puerto/base.
# Spring JDBC necesita el host/puerto por separado y el usuario/clave en propiedades.
if [ -n "${DATABASE_URL:-}" ]; then
  connection_authority="${DATABASE_URL#*://}"
  connection_authority="${connection_authority%%/*}"
  connection_hostport="${connection_authority##*@}"

  if [ -n "$connection_hostport" ]; then
    if [ -z "${DB_HOST:-}" ]; then
      DB_HOST="${connection_hostport%%:*}"
      export DB_HOST
    fi

    if [ -z "${DB_PORT:-}" ]; then
      case "$connection_hostport" in
        *:*) DB_PORT="${connection_hostport##*:}" ;;
        *) DB_PORT="5432" ;;
      esac
      export DB_PORT
    fi
  fi
fi

exec java -jar /app/app.jar
