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
