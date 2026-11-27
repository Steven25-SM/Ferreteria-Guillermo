Optional private database backup location.

If you want the new Docker installation to start from your historical catalog/data,
copy your own ferreteria_guillermo.backup here before the first `docker compose up`.
This folder is mounted read-only into the PostgreSQL container and is excluded from Git.
The restore script only runs when PostgreSQL initializes a new data directory.
Do not put customer or database backup files in a public repository.
