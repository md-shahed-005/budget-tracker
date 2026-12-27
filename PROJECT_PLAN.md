# Budget Tracker project plan

Build a mobile-friendly tracker for a small group of personal users. Each person manages their own money. Everyone shares the category list. The first release should replace the spreadsheet for one complete budget cycle.

## Recommended architecture

Use Next.js with React and TypeScript on Vercel. Keep forms, reports and server-side actions in one project. Use the Node.js runtime for authentication, validation and CSV access. Use plain CSS or Tailwind and start with accessible horizontal bars alongside numeric totals.

| Option | Fit |
| --- | --- |
| Next.js and private Vercel Blob | Recommended for a personal Vercel deployment. Store ordinary CSV files in a private store and export copies for Excel. |
| Laravel with Blade and private storage | Choose this if you already have a PHP host with persistent disk. Keep files outside the public web root and use locking and atomic replacement. Laragon works for local development. |
| Next.js and private Google Sheets | Consider if editing in a spreadsheet is essential. Grant a server identity access to a dedicated private workbook. Plan for conflicting edits and manual changes to columns. |

Vercel Functions have a [read-only app filesystem](https://vercel.com/docs/functions/runtimes). Temporary scratch space cannot preserve a ledger. Keep local development CSVs in a Git-ignored private directory behind the same storage interface. Never commit real data, expose a storage token to the browser or enable public Google Drive sharing.

## What the user sees

1. **Register and sign in.** Registration is open. Choose a unique user ID and password. Collect name, email and phone only for profile information. Allow sign-out. The first admin uses a private setup code. Admins can view and edit all users' profiles, roles, budgets, limits and expenses. Regular users have access only to their own financial data.
2. **Categories.** Everyone can view and select active categories. A designated admin can create, view, edit and archive global categories. Preserve references in past expenses. Prevent duplicate names after trimming and case normalization.
3. **Periods.** Create, list, view and edit a title, inclusive start and end dates, and an overall budget. Default to a calendar month but support salary cycles across months. Offer to copy category limits from the previous period without copying transactions.
4. **Expenses.** From the selected period, tap Add expense, select a category and enter a positive amount. Purpose and date are optional. Show a searchable list, a detail view and an edit form. Allow voiding a mistaken entry with confirmation and exclude it from totals.
5. **Reports.** Select a period, review totals and expand any category to see dates, amounts and purposes. Export a summary or the filtered expense list as an Excel-compatible CSV. Keep Add expense within easy reach on phones.

## Dashboard based on the example

For 15 November through 17 December 2026, assume the initial available amount is 35,000. The 20 category budgets add up to 34,000. This leaves 1,000 unallocated. Both dates count, so the period covers 33 days.

| Category | Spent | Left | Budget | Details |
| --- | ---: | ---: | ---: | --- |
| Home | 0 | 10,000 | 10,000 | View entries |
| Internet | 0 | 1,000 | 1,000 | View entries |
| Other 18 categories combined | 0 | 23,000 | 23,000 | |
| Total | 0 | 34,000 | 34,000 | |

Display all categories separately in the app. Keep zero-budget rows visible when they have spending. Show these calculations above the table.

- **Spent** = sum of active expenses in the period.
- **Available** = overall budget minus spent.
- **Unallocated** = overall budget minus all category limits. Warn if negative.
- **Category left** = category limit minus category spending. Show negative values and an over-budget label. Avoid dividing by zero.

For example, recording an Internet payment of 600 leaves 400 for Internet and 34,400 available overall. Unallocated remains 1,000. Display a spent-versus-budget bar for each category with text labels. Treat savings as a normal allocation initially. If savings transfers need separate reporting, add a transfer type later.

## Private CSV layout

| File | Columns |
| --- | --- |
| accounts.csv | id, login, hash, name, email, phone, admin, version |
| categories.csv | id, name, archived |
| ledger-{id}.csv | type, id, title, start, end, budget, limits, period, category, date, purpose, amount, voided |

Use server-generated internal IDs. Verify ownership or admin access on the server. Each expense references a period by ID. Store limits as a JSON map in the period row, money as integer poisha and calendar dates as ISO strings. Calculate totals on read.

### Rules and safeguards

- Reject reversed and overlapping ranges for the same user. Keep blank expense dates as undated. Reject supplied dates outside the selected range. Prevent date changes that would exclude active entries.
- Use a maintained authentication library with secure HTTP-only cookies, session expiry, login throttling and server-side access checks. Store only [Argon2id password hashes](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Never export accounts. Provide an admin-assisted recovery process before opening registration beyond the initial group.
- Use a CSV library for UTF-8, quotes, commas and multiline notes. Protect exported text against spreadsheet formula injection. Keep phone numbers as strings.
- Read current private files with useCache disabled. Use the file ETag with ifMatch for updates and create-only writes for new files. On conflict, reload and merge independent additions by stable ID. Ask the user to resolve conflicting edits to the same record. Reuse submission IDs on retries. See the [Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk).
- Save the period and its limits together. Missing limits default to zero. Back up private files to a separate restricted location and test a restore before using real data.

## Delivery milestones

| Phase | Work | Completion check |
| --- | --- | --- |
| 1 · Storage proof | Set up Next.js, local CSV adapter, private Blob adapter and preview deployment using test data | Save, redeploy and read the same entry. Simultaneous additions both survive. |
| 2 · Accounts and categories | Registration, login, logout, roles and shared category management | Two accounts see the same categories. Neither can read, edit or export the other's records. |
| 3 · Budget setup | Period forms, limits, copy previous allocations and balance calculations | Reproduce the example totals and support the cross-month range. |
| 4 · Daily entry | Mobile entry form, list, details, edit and void | Test blank dates, invalid amounts, repeated submissions, out-of-range dates and quoted text. |
| 5 · Reports | Summary, category bars, drill-down, filters and CSV export | The 600 example reconciles across every view and export. Test overspending with a zero limit. |
| 6 · Release | Separate production secrets and storage, backup, restore, phone testing and usage checks | Restore a test period, verify totals and confirm anonymous access is denied. |

Allow roughly 7–10 focused developer days for a small first release, assuming one developer familiar with Next.js, one currency per period and no automated email workflow.

## Hosting and growth

For [personal, non-commercial use](https://vercel.com/pricing), begin on Hobby. The [Blob allowance](https://vercel.com/docs/vercel-blob/usage-and-pricing) includes 1 GB of storage, 10,000 simple operations, 2,000 advanced operations and 10 GB of transfer per month. A save can involve multiple operations. Monitor actual usage during the first cycle and alert before the quota is reached.

Defer recurring bills, spending trends, automated reminders and shared household budgets until the basic workflow is reliable. If usage grows, review file sizes, write conflicts and hosting limits before inviting more users.
