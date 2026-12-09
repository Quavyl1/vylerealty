# Supabase setup

The initial migration is prepared at `migrations/20261208000000_initial_vylerealty_schema.sql`. It creates seller profiles, listings (including capped highlight tags), property-image metadata and private enquiries (including question/viewing intent and optional viewing preferences), plus indexes, timestamp triggers and Row Level Security policies.

**It has not been applied to a Vylerealty project yet.** The migration is safe to review locally first; no Supabase project has been modified for this app.

## Next step

Choose the Supabase project that should host Vylerealty, then share only its **project reference** (not a database password, API key or service-role key). The connected Supabase tool can then review and apply the migration to that project.

For a local CLI workflow, authenticate with `supabase login`, link the project, and apply migrations with the Supabase CLI. Keep database passwords and service-role keys out of this repository; only a publishable/anon key may be used in a browser, and only after RLS is verified.

Public access is limited to approved listings and their images. Public visitors may submit a bounded enquiry for an approved listing; only the listing owner can read it. Seller roles cannot approve their own listings. Add rate-limiting or spam protection for enquiries before production.
