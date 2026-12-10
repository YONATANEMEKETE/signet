# Auth is Better Auth on the application's Postgres schema

Signet uses Better Auth with the Drizzle adapter for GitHub OAuth, sessions, and accounts. Supabase provides managed Postgres only; Supabase Auth is not used. This keeps Users, sessions, and Workspaces in one schema that local tests and migrations can exercise without a second identity system.

**Considered Options**: Supabase Auth (faster setup, managed sessions, but identity in `auth.users` outside Drizzle and a separate RLS model); custom auth (rejected: security surface not worth the time).

**Consequences**: Signet owns the auth tables and must keep them migrated. GitHub is the only provider in v1. Dashboard authorization is enforced by the NestJS API and scoped by Workspace; the Next.js client is not a security boundary. A weekly `select 1` prevents the Supabase free project from pausing after seven idle days.
