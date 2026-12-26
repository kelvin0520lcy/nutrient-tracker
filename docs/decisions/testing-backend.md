# S03 · Isolated testing backend

Daily Plate needs a verified database connection before scan development. The testing project is [daily-plate-testing](https://supabase.com/dashboard/project/quvnezsmmuzcgswteott) in Singapore, separate from production. Supabase quoted US$0 monthly at creation. Recheck pricing before enabling paid capabilities.

## Decision and limits

Use a Supabase Edge Function and PostgreSQL 17. The function calls the version RPC over the Data API with the runtime's default publishable key. This checks the database round trip without a direct pool, privileged secret or third-party runtime dependency. A direct mobile connection to private tables would broaden access unnecessarily. A version check alone cannot prove future user authentication or scan accounting.

The gateway verifies a JWT. The smoke test uses the project's legacy anonymous JWT, which identifies the project only. The public RPC returns a constant integer and exposes no user data. Keep scan authorization separate and require verified user identity and membership before any future scan. Review the smoke credential when retiring legacy keys.

The empty private scan access table references Auth users with cascading deletion. Only administrators grant membership. Service role has read permission. Mobile roles lack schema usage and table grants. RLS deliberately has no client policies, hence the informational security advisor finding. Keep the schema outside the Data API exposed schemas. No diary sync, mobile network calls, user enrolment, uploads, usage ledger or paid scans are enabled.

## Verification

Run from the workspace root with the pinned Node version. PGlite 0.6.4 (Apache-2.0, development only) runs PostgreSQL in memory with synthetic Supabase roles and a minimal Auth fixture. No Docker or live credentials are needed for npm run check. Deno 2 validates the function separately.

~~~sh
npm run test:gateway
deno check --no-config supabase/functions/plate-health/index.ts
deno test --no-config supabase/tests/health.test.mjs
node --env-file=private/backend/.env.testing tools/smoke-backend.mjs
~~~

Only the final command uses the network. On this Mac the ignored file is prepared. On another machine set PLATE_TEST_ANON_JWT to the testing project's anonymous JWT in that file. Never use a service key. The script pins the testing hostname and refuses redirects.

The deployed migration is 20261225113449_plate_access. Function plate-health v1 passed GET without a JWT (401), GET with a project JWT (200 with version 1) and POST with a project JWT (405). SQL inspection confirmed zero members, RLS enabled and both client roles denied. Health and performance advisors were clear.

## Deployment and recovery

For a new isolated environment, check the project reference and migration history first. Use the Supabase CLI from the repository root with a separately authenticated account.

~~~sh
supabase link --project-ref "$TEST_PROJECT_REF"
supabase db push --dry-run
supabase db push
supabase functions deploy plate-health --project-ref "$TEST_PROJECT_REF"
~~~

Review pending SQL before applying. Keep JWT checks enabled. The existing testing environment already has this migration. For rollback disable or remove the testing function and leave the private schema intact. Reapply a known good function revision or issue a forward migration after testing. Offline builds remain compatible. Never replace an existing diary or drop access records as part of rollback.
