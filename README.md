# FLOWMETRIC MoneyFlow

MoneyFlow is a browser-based personal finance dashboard by FLOWMETRIC.

## Run locally
Open `index.html` in a modern browser. No build step is required.

## Features
- Dashboard with financial summaries and charts
- Accounts and transactions
- Budgets, bills and savings goals
- Reports and settings
- CSV export, JSON backup and restore

## Current limitations
This is a **frontend-only demo**. Data is stored in your browser's localStorage, not in a cloud database. There is currently **no user authentication, subscription billing, or server-side storage**. Do not treat it as a production finance service.

## Next steps
1. Add Supabase Auth and PostgreSQL tables with Row Level Security.
2. Migrate localStorage data to authenticated user records.
3. Add secure Stripe subscription billing through a server-side API.
4. Deploy the frontend and test authentication, persistence and access control.

Do not commit API secrets, service-role keys or Stripe secret keys to this repository.
