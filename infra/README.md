# Self-hosted Supabase

`infra/supabase/` is the official Supabase Docker setup
(upstream commit in `supabase/.supabase-upstream-commit`), with Google OAuth
enabled in the `auth` service. The app only uses Auth + PostgREST.

## First-time setup

```sh
cd infra/supabase
cp .env.example .env
sh utils/generate-keys.sh --update-env
sh utils/add-new-auth-keys.sh --update-env
# edit .env: GOOGLE_CLIENT_ID, GOOGLE_SECRET, SITE_URL, ADDITIONAL_REDIRECT_URLS,
#            SUPABASE_PUBLIC_URL, API_EXTERNAL_URL (for prod domains)
docker compose up -d
```

In Google Cloud Console, add `${API_EXTERNAL_URL}/callback`
(e.g. `http://localhost:8000/auth/v1/callback`) as an authorized redirect URI.

## Copy data from the hosted project (one time)

```sh
CLOUD_DB_URL='postgresql://postgres.<ref>:<password>@<pooler-host>:5432/postgres' \
  sh infra/supabase/migrate-from-cloud.sh
```

## Point the app at it (`.env.local`)

```sh
NEXT_PUBLIC_SUPABASE_URL=http://localhost:8000        # public gateway URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<SUPABASE_PUBLISHABLE_KEY from infra/supabase/.env>
SECRET_KEY=<SUPABASE_SECRET_KEY from infra/supabase/.env>
```

The app's compose files join the `supabase_default` network and set
`SUPABASE_INTERNAL_URL=http://api-gw:8000` for server-side calls, so start the
Supabase stack before the app.

Studio (dashboard): `http://localhost:8000`, using `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` from `.env`.
