# DigitalHub

DigitalHub is a Next.js workspace for managing provider accounts, domains, hosting, email, subscriptions, and API usage.

## Supabase Setup

The app expects `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` or `.env`. Never add a Supabase service-role key to client code or commit environment files.

Apply `supabase/migrations/20261221000000_create_workspace_tables.sql` in the Supabase SQL Editor (or through your linked Supabase CLI project). It creates the six resource tables, the workspace settings table, and owner-scoped RLS policies. The migration must be applied before database requests can succeed.

For immediate email/password signup, turn off **Confirm email** in Supabase Authentication's Email provider settings. With confirmation enabled, Supabase intentionally withholds a session until email ownership is verified, so the app cannot sign the user in immediately.

The dashboard requires a Supabase Auth session. Sign-up, sign-in, and sign-out use Supabase Auth. The proxy protects dashboard navigation; API route handlers verify the user independently; RLS enforces row ownership in Postgres.

## API Structure

- `src/lib/http.ts` is the shared client HTTP transport.
- `src/lib/api-urls.ts` contains resource endpoint URLs.
- `src/features/<resource>/api/` contains each page's request module.
- `src/app/api/[resource]/` contains authenticated CRUD route handlers.
- `src/lib/resource-db.ts` maps API resource fields to database columns.

API usage identifiers and costs remain sample values. No external provider APIs or real API secrets are connected.

## Development

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run lint
npm run build
```
