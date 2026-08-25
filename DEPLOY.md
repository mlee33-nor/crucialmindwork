# Deploying Level Ground

The production build works today — `npm run build` exits clean and prerenders
53 pages, including all 27 library essays. The only thing standing between this
repo and a live deployment is a Postgres database and five secrets.

## What is static and what is not

| | Routes | Needs a database |
| --- | --- | --- |
| Static / SSG | landing, library, all 27 essays, workshops, glossary | No |
| Dynamic | dashboard, drills, journal, progress, prep, settings, simulator | **Yes** |

Static pages serve in 6–16ms in production against 300–500ms in development.
The dynamic half throws on every request without `DATABASE_URL` — and note that
Next renders an error boundary and still returns **HTTP 200**, so a naive
status-code health check will report a completely broken deploy as healthy.
`/library` is used as the healthcheck path because it is static and will come
up even if the database is misconfigured; check a dynamic route by eye before
calling a deploy good.

## Railway

Railway is a good fit here: its Postgres plugin injects `DATABASE_URL` into the
app service automatically, which is the one variable that is awkward to manage
by hand.

### 1. Create the project

```
railway login
railway init            # or: railway link, if the project already exists
```

Or from the dashboard: **New Project → Deploy from GitHub repo** and pick this
repository.

### 2. Add Postgres

**New → Database → PostgreSQL.** Railway sets `DATABASE_URL` on the app service
once the two are in the same project. Do not paste it in by hand — if you do,
it will not rotate when Railway rotates the database credentials.

### 3. Set the secrets

In **Variables** on the app service:

```
SESSION_SECRET     openssl rand -base64 32
OPENAI_API_KEY     sk-proj-...
HUME_API_KEY       ...
HUME_SECRET_KEY    ...
HUME_CONFIG_ID     ...
```

Railway variables are encrypted at rest and are never exposed to the browser.
The only values that reach client JavaScript are the two `NEXT_PUBLIC_` ones,
both of which are non-secret configuration.

`OPENAI_API_KEY` is the one people miss. It appears nowhere in `src/` — the
OpenAI SDK reads it implicitly — so a deploy without it starts perfectly and
then fails on the first drill check and every debrief.

### 4. Run the migrations

Once, against the Railway database, from your machine:

```
railway run npm run db:migrate
```

Both migrations are already in `drizzle/`. This is deliberately not wired into
the start command: `drizzle-kit` is a devDependency and production installs
prune it, and migrating on every boot means every restart of every replica
races the others.

### 5. Deploy

```
railway up
```

Railway reads `railway.json` for the build and start commands.

## Anywhere else

Vercel, Fly, Render and a plain VPS all work — nothing here is Railway
specific. Provision Postgres (Supabase and Neon both have usable free tiers),
set the same five variables, run `npm run db:migrate`, then:

```
npm ci
npm run build
npm start
```

`next start` binds to `PORT` if the platform sets one.

## Secrets

`.gitignore` covers `.env`, `.env.local` and `.env*.local`. Nothing with a real
value should ever be committed — this repository is public.

Verified against a production build: the four secrets in a local `.env.local`
appear in **zero** of the 64 client bundle files and **zero** of the 110
prerendered HTML/RSC files. The architecture that keeps it that way:

- Only two `NEXT_PUBLIC_` variables exist, and neither is a credential.
- `src/app/api/voice/token/route.ts` mints a short-lived Hume access token
  server-side, so `HUME_SECRET_KEY` never leaves the server.
- The database module is `server-only`.

If you ever need a secret in the browser, the answer is a route handler that
mints a scoped, expiring token — the voice route is the pattern to copy.
