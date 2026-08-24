# Liquibase engineering notes

PostgreSQL composite constraints must be verified against the actual database catalog after migration. In particular, confirm that an intended `UNIQUE(a, b)` was not generated as `UNIQUE(a)` because of changelog column-list parsing. Use `pg_constraint` and `pg_get_constraintdef` as the final verification source.
