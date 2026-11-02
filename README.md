# FLOWMETRIC MoneyFlow

A premium-looking personal finance dashboard with Supabase email authentication and per-user cloud synchronization.

## Current status
- Dashboard, accounts, transactions, budgets, bills, goals, reports, CSV and JSON export
- Supabase email/password signup, sign-in, password reset and sign-out
- Financial dashboard state saved per authenticated user to `public.app_state` under Row Level Security
- Empty personal dashboard for newly registered users (demo records are not shared)
- Additional normalized tables: profiles, accounts, transactions, budgets, bills, goals
- Subscription tables prepared for a future **server-side** Stripe integration, but **payments are not active**

## Try it
Host `index.html` on an HTTPS static site (Cloudflare Pages is one option). Set your deployed URL in Supabase Authentication → URL Configuration → Site URL and Redirect URLs. Confirm the email/password provider is enabled. Register, verify your email, sign in, create an account, add a transaction, then sign in from another device to check cloud sync.

**Important:** Supabase's default email service is rate-limited; configure a custom SMTP provider before a public launch. Do not launch paid subscriptions or accept sensitive real-world customer data without a security and privacy review.

## Architecture
The static HTML frontend uses a **publishable** Supabase key (safe for the browser). Supabase Auth manages sessions. RLS restricts database records to the signed-in owner. The legacy dashboard data shape is stored as JSON in `app_state` for compatibility; normalized tables are staged for future migration. The current sync is last-write-wins and is not conflict-free across simultaneously open devices.

## Development caveats
- Frontend/browser end-to-end tests have not yet been completed.
- This is an early beta, not a production-ready finance SaaS.
- Stripe Checkout, webhooks, entitlements, invoices and tax compliance are not yet implemented.
- Hosting/deployment must be configured separately.
- Do not commit service-role keys, secret keys, or database passwords.

## MoneyFlow 2.0 audit (2026-11-02)
- Backup branch: `backup-before-moneyflow-2-0-2026-11-02` (snapshot before UI changes).
- Supabase security advisor: no high-severity table exposure warnings. One informational RLS notice is intentional: `processed_webhook_events` has **no client policy**, and its client grants are revoked.
- Outstanding Auth warning: leaked-password protection is disabled. Enable it in Supabase Auth security settings if available on your plan.
- RLS reviewed: `app_state` has owner-scoped SELECT/INSERT/UPDATE/DELETE policies; `subscriptions` only allows owner SELECT; webhook events are backend-only.
- Database performance: added indexes for missing foreign-key coverage.
- Mobile: sticky horizontal navigation, touch-sized controls, responsive cards, horizontally scrollable tables, modal scrolling, keyboard focus indicators, narrow-screen layout.
- Cloud reliability: signing out explicitly flushes the current snapshot; a failed save blocks sign-out with a warning.
- Import security: backup JSON validation rejects malformed IDs and unsafe transaction/date shapes before restoring.
- Static JavaScript syntax checked; browser/device regression testing still required.

### Manual regression checklist
1. On a narrow phone, check navigation, chart, cards, table horizontal scrolling and transaction modal.
2. Add a test transaction, immediately sign out, sign back in, verify it remains.
3. Export a JSON backup and import it back; confirm totals match.
4. Verify a second account cannot read the first account's data. Use only test accounts and test values.
5. Check email verification and password reset with the production URL.
6. Confirm Vercel deployed the latest `main` commit before treating these fixes as live.

### Current limitations
- Cloud sync remains last-write-wins, so simultaneous edits from two devices can overwrite one another.
- The app stores the legacy JSON dashboard document in `app_state`; normalized tables are staged for a later migration.
- A full browser security audit, penetration test, accessibility audit, and mobile device matrix are not complete.
