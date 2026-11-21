#!/bin/sh
#
# One-time copy of the hosted Supabase project into this self-hosted stack.
#
# Copies:
#   - public schema: tables, functions, RLS policies, grants (schema + data)
#   - auth.users / auth.identities data, so user UUIDs (and every public.*
#     row that references them) stay valid and Google logins map to the
#     same accounts
#
# Usage (stack must be running: `docker compose up -d`):
#   CLOUD_DB_URL='postgresql://postgres.<ref>:<password>@<host>:5432/postgres' \
#     sh migrate-from-cloud.sh
#
# Use the *Session pooler* connection string from the hosted dashboard
# (Connect button). The direct connection is IPv6-only and usually fails
# from inside Docker.
#
# Dumps are kept in ./backups/ (gitignored).

set -eu

: "${CLOUD_DB_URL:?Set CLOUD_DB_URL to the hosted project's session pooler URL}"

cd "$(dirname "$0")"

DB_CONTAINER=supabase-db
OUT="backups/cloud-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"

# pg_dump/psql from the local Postgres 17 image, pointed at the cloud DB.
cloud() {
    docker exec -i -e CLOUD_DB_URL="$CLOUD_DB_URL" "$DB_CONTAINER" sh -c "$1"
}
# psql as superuser on the local DB (needed for ALTER OWNER and replica mode).
local_psql() {
    docker exec -i -e PGOPTIONS="${PGOPTIONS:-}" "$DB_CONTAINER" \
        psql -h localhost -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -q "$@"
}

echo "==> Checking connections"
cloud 'psql "$CLOUD_DB_URL" -Atc "select version()"' >/dev/null
existing=$(local_psql -Atc "select count(*) from pg_tables where schemaname = 'public'")
if [ "$existing" != "0" ]; then
    echo "Local public schema already has $existing tables; refusing to overwrite." >&2
    echo "Reset with: sh reset.sh   (destroys the local database)" >&2
    exit 1
fi

echo "==> Checking for triggers on auth.users (not copied automatically)"
triggers=$(cloud 'psql "$CLOUD_DB_URL" -Atc "select tgname from pg_trigger where tgrelid = '"'"'auth.users'"'"'::regclass and not tgisinternal"')
if [ -n "$triggers" ]; then
    echo "WARNING: hosted auth.users has triggers that must be recreated by hand:" >&2
    echo "$triggers" >&2
fi

# pg_attver column options are hosted-only internals; self-hosted Postgres rejects them.
echo "==> Dumping public schema"
cloud 'pg_dump "$CLOUD_DB_URL" --schema=public --schema-only' \
    | sed -e '/^CREATE SCHEMA public;$/d' -e '/^COMMENT ON SCHEMA public IS/d' \
          -e '/^ALTER TABLE ONLY .* ALTER COLUMN .* SET (pg_attver=[0-9]*);$/d' \
    > "$OUT/public-schema.sql"

echo "==> Dumping public data"
cloud 'pg_dump "$CLOUD_DB_URL" --schema=public --data-only' > "$OUT/public-data.sql"

# auth.* is owned by the Auth service and its columns drift between versions
# (e.g. generated columns), so rows are exported as JSON and inserted using
# only the columns both sides share.
echo "==> Dumping auth users"
for t in users identities; do
    cloud "psql \"\$CLOUD_DB_URL\" -Atc 'COPY (SELECT to_jsonb(t) FROM auth.$t t) TO STDOUT'" \
        > "$OUT/auth-$t.jsonl"
done

echo "==> Restoring schema"
local_psql --single-transaction < "$OUT/public-schema.sql"

echo "==> Restoring data (FK checks and triggers off during load)"
{
    echo "BEGIN;"
    for t in users identities; do
        echo "CREATE TEMP TABLE _cloud_$t (j jsonb);"
        echo "COPY _cloud_$t FROM STDIN;"
        cat "$OUT/auth-$t.jsonl"
        printf '\\.\n'
    done
    cat <<'SQL'
DO $$
DECLARE t text; cols text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users', 'identities'] LOOP
    EXECUTE format(
      $q$SELECT string_agg(quote_ident(column_name), ', ')
         FROM information_schema.columns
         WHERE table_schema = 'auth' AND table_name = %L
           AND is_generated = 'NEVER'
           AND EXISTS (SELECT 1 FROM %I WHERE j ? column_name)$q$,
      t, '_cloud_' || t) INTO cols;
    EXECUTE format(
      'INSERT INTO auth.%I (%s) SELECT %s FROM %I c, jsonb_populate_record(NULL::auth.%I, c.j) r',
      t, cols, cols, '_cloud_' || t, t);
  END LOOP;
END $$;
SQL
    cat "$OUT/public-data.sql"
    echo "COMMIT;"
} | PGOPTIONS='-c session_replication_role=replica' local_psql

echo "==> Reloading PostgREST schema cache"
local_psql -c "NOTIFY pgrst, 'reload schema'"

local_psql -c "ANALYZE"
echo "==> Row counts"
local_psql -c "select 'auth.users' as table, count(*) from auth.users
               union all select relname, n_live_tup from pg_stat_user_tables
               where schemaname = 'public' order by 1"

echo "Done. Dumps saved in infra/supabase/$OUT"
