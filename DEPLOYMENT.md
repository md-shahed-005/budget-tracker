# Deploy Pocketa to Vercel

Use **Vercel Hobby** for a small personal tracker, **GitHub** for the private source code and **Vercel Blob (Private)** for the CSV files. No separate database, PHP server or paid domain is needed. Check [Hobby eligibility](https://vercel.com/pricing) and [Blob usage limits](https://vercel.com/docs/vercel-blob/usage-and-pricing) before inviting users.

**Decide what happens to your local account first.** This installation has a local `.data/accounts.csv`. A deployment starts with separate storage. Choose **Fresh start** to register again online, or **Keep local accounts** to copy the private files in step 4. Neither option changes your local files.

## 1. Put the code in a private GitHub repository

1. Open [GitHub → New repository](https://github.com/new). Name it `budget-tracker`, choose **Private**, and leave the README, license and .gitignore options empty. Create the repository.
2. In PowerShell, run the following from your computer. This project folder has no Git repository yet. Run the initialization only once.

```powershell
Set-Location 'E:\laragon\laragon\www\php_8.5\Budget-Tracker'
git init -b main
git add .gitignore .vercelignore .htaccess app lib scripts tests next.config.mjs package.json package-lock.json tsconfig.json README.md PROJECT_PLAN.md DEPLOYMENT.md
git diff --cached --name-only
```

3. Check the displayed list. **Stop if it contains any CSV file, .data, .env.local, .vercel, credentials or backups.** Keep those files off GitHub, even in a private repository.
4. Replace `YOUR-GITHUB-USERNAME` below with your GitHub username. Sign in to GitHub when prompted.

```powershell
git commit -m "Initial Budget Tracker deployment"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/budget-tracker.git
git push -u origin main
```

## 2. Create the Vercel project

1. Sign in at [Vercel](https://vercel.com/login) with GitHub. Open [New Project](https://vercel.com/new).
2. Find `budget-tracker` and click **Import**. If it is missing, allow the Vercel GitHub app access to that repository.
3. Use the settings below and click **Deploy**. Wait for **Ready**. This first deployment creates the project. Leave registration until step 5.

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | Repository root, the folder containing package.json |
| Production branch | main |
| Node.js | 24.x, the version used locally. Check Settings → Build and Deployment if necessary. |
| Install command, build command and output directory | Keep the Next.js defaults |

The first URL may show the sign-in screen before storage is connected. Keep the link to yourself during setup. [Vercel project setup](https://vercel.com/new) · [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

## 3. Connect private CSV storage

1. In your Vercel **project**, open **Storage → Create Storage → Blob → Continue**.
2. Name the store `pocketa-production`. Set access to **Private**. Choose a region close to the project's functions.
3. Connect it to **Production only**. Select **Add a read-write token env var to this connection**. Leave the custom prefix empty. If you missed this option, open the store's **Projects** tab and edit the project connection.
4. In **Settings → Environment Variables**, confirm that Production has **BLOB_READ_WRITE_TOKEN**. The current app checks for this exact name. A store ID alone will not enable storage.

[Private Blob setup](https://vercel.com/docs/vercel-blob/private-storage) · [Read-write token instructions](https://vercel.com/docs/vercel-blob/using-blob-sdk)

## 4. Choose how to start

### Fresh start — simplest

Leave the store empty. Continue to step 5. Your local user ID and password will not work online until you register there.

### Keep local accounts — optional

Do this **before anyone registers online**. Pause local edits. Make a backup of the entire `.data` directory outside the repository and outside Laragon's public web root.

1. Open the new **private** store. Confirm it is empty. If it already contains data, stop and use a separate empty store to avoid mixing accounts.
2. Use the store's file upload control if available. Upload the original CSV files directly to the store root, preserving their exact filenames. Do not upload the enclosing folder, report exports, lock files or .env.local.
3. If using the [Vercel CLI](https://vercel.com/docs/cli/blob) instead, open PowerShell at the project root. Run `npx vercel login` and `npx vercel link`. Select your existing project. Skip downloading environment variables so your local configuration stays intact. Copy the production store ID from the Blob dashboard and replace the placeholder below. Verify the list is empty before running the upload loop.

```powershell
$store = 'YOUR-PRODUCTION-STORE-ID'
npx vercel blob list --store $store
```

```powershell
foreach ($file in Get-ChildItem -LiteralPath .data -File -Filter '*.csv') {
    npx vercel blob put $file.FullName --access private --store $store --pathname $file.Name
    if ($LASTEXITCODE -ne 0) { throw 'Upload failed. Check the store before retrying.' }
}
npx vercel blob list --store $store
```

4. Verify the filenames match. At the time of writing this project has only `accounts.csv`. If you have since changed categories or entered budgets, also include `categories.csv` and every `ledger-<UUID>.csv`. Do not rename files or open and resave them in Excel.

Migration is a one-time copy. Local changes do not sync with Vercel. Keep using the hosted app for new entries.

## 5. Add production secrets and redeploy

In a private PowerShell window run this command **twice**. Each run prints a different 64-character value. Save the two values separately in a password manager.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

In **Project → Settings → Environment Variables**, select **Production** and save each value as a secret. Paste just the value without quotes. Do not use a `NEXT_PUBLIC_` prefix.

| Name | What to enter |
| --- | --- |
| SESSION_SECRET | First generated value. Changing it signs everyone out. |
| ADMIN_SETUP_CODE | Second generated value, used only to register the first admin. Skip if you imported an existing admin. |
| BLOB_READ_WRITE_TOKEN | Added by the storage connection in step 3. Verify it is present. |

Leave `DATA_DIR` unset. Use separate secrets and a separate private store if you later enable Preview deployments for testing.

Go to **Deployments → latest production deployment → … → Redeploy**. Choose Production and wait for **Ready**. Open the project's production domain, usually `https://your-project.vercel.app`. Bookmark that address for your phone and computer. Changes to environment variables require a new deployment. [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Redeploy instructions](https://vercel.com/docs/deployments/managing-deployments)

## 6. Set up the administrator

- **Imported an existing admin?** Sign in with the previous user ID and password. Confirm **Users** is visible.
- **No administrator yet?** Choose **Create account**, enter a unique user ID, name and a password of at least eight characters. Expand **First administrator setup** and enter the production `ADMIN_SETUP_CODE`. Submit and confirm **Users** appears. Once confirmed, remove `ADMIN_SETUP_CODE` from Production and redeploy. Leave the other variables in place.
- **Regular users** leave the setup code blank. An admin can use **Users → Manage → Edit profile** to change another user's details or permissions.

**Before sharing the link:** Anyone who can reach the production app can register. Admins can see and edit every account's finances. Private Blob protects stored files, not the registration page. Vercel's [Standard Protection](https://vercel.com/docs/deployment-protection) excludes production domains. For invite-only access, add a registration restriction or an access gate before launch. The current login throttle is per server instance. Consider a platform rate limit on `/api` before wider use.

## 7. Verify before entering real expenses

- Open a private browser window. Only sign-in and registration should appear.
- Sign in, create a budget of 35,000 and record an expense of 600. Confirm the available balance is 34,400.
- Refresh, sign out and sign back in. Check the entry and balance again.
- In Storage, confirm `accounts.csv` and a ledger CSV exist. Redeploy once and confirm the entry survives.
- Check that a regular account cannot see another user's budget or the Users menu. Verify the admin can manage the regular account.
- Keep a protected backup of all private CSVs together. Test restoration in a separate empty private store. Report exports alone cannot restore accounts.

## Future updates and common issues

Push reviewed code changes to `main` to trigger a new deployment. Keep the same production store connected. A code rollback does not undo CSV changes. Monitor storage and operation usage in the Vercel dashboard.

| Symptom | Check |
| --- | --- |
| Connect private Blob storage first | Check the token checkbox, exact variable name and Production scope, then redeploy. |
| Configure SESSION_SECRET | Set a fresh secret of at least 32 characters and redeploy. |
| Invalid or already used admin setup code | Confirm the production code and whether an admin already exists. Local and production codes differ. |
| Local login fails online | Verify that accounts.csv was imported at the store root or register on the fresh installation. |
| Data appears missing | Verify the domain, signed-in account, selected period and connected store before writing anything. |
| Data changed in another window | Refresh and reapply the edit to the latest record. |
