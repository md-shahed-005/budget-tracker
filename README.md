# Pocketa

A personal budget tracker built with Next.js, TypeScript and private CSV files. Amounts use BDT, stored as integer poisha. Use Node.js 24 and npm.

## Run locally

1. Run `npm ci` and `node scripts/setup.mjs` from the project root. Setup creates a private .env.local if absent.
2. Run `npm run dev` and open http://localhost:3000. Sign in to access the workspace.
3. Choose **Create account**. To become the first admin, expand **First administrator setup** and enter only the ADMIN_SETUP_CODE value from .env.local. Leave that field empty for regular accounts. Never share SESSION_SECRET.
4. Choose **New budget**, enter a title, dates and total, then optionally set limits. The Budgets page can copy allocations into a new period. The date on an expense may be blank. A dated expense must be within its selected period.
5. Admins manage the shared category list and use **Users → Manage** to open a user's workspace. The profile control edits the selected person's name, user ID, contact details, password or administrator status. Administrators can see all financial records. Make this clear to everyone before inviting them.

## Data and recovery

Without a Blob token the server uses .data in the project root. Keep this directory outside any public document root. In particular, do not expose the project through a Laragon static file server. Use Next.js to serve it. For increased isolation set DATA_DIR to an absolute private directory outside www. Keep .env.local and all data out of Git.

- accounts.csv holds user IDs, profiles, roles, session versions and password hashes.
- categories.csv is created on the first category edit. Before then the app uses built-in categories.
- ledger-<user UUID>.csv contains one row per period or expense. The limits field holds a JSON map from category IDs to integer amounts.
- A stale edit is rejected. Reload to see the latest data before reapplying your changes.
- Back up the entire data directory or private store to a separate protected location while writes are paused. To restore, stop the server, preserve a copy of the current files, restore the matching set, rotate SESSION_SECRET and restart. Report CSV exports are for analysis and omit credentials and voided entries.

## Production

Follow the [Windows and Vercel deployment guide](./DEPLOYMENT.md) for initial setup, existing account migration and verification.

Create a Vercel project with a **private** Blob store and supply BLOB_READ_WRITE_TOKEN, SESSION_SECRET and ADMIN_SETUP_CODE as server-only environment variables. Generate fresh random secrets for production. Do not reuse development data or secrets. Use separate stores for preview and production. A Vercel deployment refuses local storage without a Blob token.

Registration is open. Before exposing the app publicly, configure platform-level rate limits for /api and restrict access to the intended group. The built-in login throttle is per process. Password recovery is admin-assisted. The app is designed for small groups and reads the selected ledger into memory. Verify create, edit, reload, backup and restore on a private preview before entering real data.

## Verification

Run `npm run build` and then `npm test`. Tests start a local production server on port 34219 with an isolated temporary directory and generated credentials. Set UI_TEST=1 for desktop and mobile checks with headless Edge. Set BROWSER_CHANNEL=chrome to use Chrome instead.
