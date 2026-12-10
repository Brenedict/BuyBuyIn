# Changelog

All notable changes to this project are documented here.

## [Unreleased] — Server deployment to Vercel (client stays local)

### Added

- **Server on Vercel** — the Express API is deployed as a single Vercel Function.
  Because Vercel transpiles TypeScript files individually and does not bundle ESM
  apps, `scripts/build-vercel.mjs` uses esbuild to produce `api/index.js` (first-party
  code and `@buybuyin/shared` inlined, npm packages left external). `vercel.json`
  generates the Prisma client and builds that bundle before deployment.
- The local dev entrypoint (`server/src/server.ts`) was split from the app definition
  (`server/src/app.ts`) so the same Express app can be exported as a Vercel function.

### Changed

- **Refresh token cookie** — in production it now uses `SameSite=None; Secure` because
  the local client (`http://localhost:5173`) calls the deployed API cross-origin.
  Some browsers with third-party cookie blocking enabled may still reject it; if
  refresh breaks, proxy the API through the local dev server instead.
- **Database connections** — Prisma now uses a `pg` pool capped at one connection per
  function instance and `attachDatabasePool` (from `@vercel/functions`) so idle
  connections are released before Vercel suspends the instance.

### Notes

- **Database pooler:** the Vercel deployment intentionally keeps using Supabase's
  **session pooler (port 5432)**. Session mode holds a connection per warm serverless
  instance, so if pooler connection-limit errors or timeouts appear under load, switch
  `DATABASE_URL` to the **transaction pooler (port 6543)** with `sslmode=require`.
- Email HTML templates are included in the Vercel function via
  `functions["api/index.js"].includeFiles` in `vercel.json`.

## [Unreleased] — Manage / Edit / Delete actions for registration entities

### Added

- **Businesses (Super Admin)** — Edit and Delete actions per row.
  - Edit opens a popup (pre-filled) that updates the business `name` and `location`.
  - Delete removes only the Business row. Linked rows (branches, subscriber accounts, products,
    suppliers, business subscriptions) are **orphaned** via the DB's `SET NULL` constraints —
    they are never cascade-deleted.
- **Subscriber Accounts (Super Admin)** — Status column, plus Edit and Manage actions per row.
  - Edit updates FN / LN / email and business assignment.
  - Manage opens a radio popup: **Deactivate / Delete** (or **Reactivate / Delete** when the
    account is already deactivated).
  - Delete confirmation shows how many other subscribers remain linked to the same business,
    with a clear warning when this is the last one.
- **Manage User (HQ Admin)**:
  - Branches table: Edit + Delete wired to real data. Deletion uses the **branch cascade** (below).
  - Branch Managers table: actions limited to Edit + Manage; a Status column was added.
    Manage supports deactivate/reactivate/delete, and the delete confirmation shows how many
    managers remain linked to the same branch.
- **Manage Users (Branch Manager)** — Cashier table actions limited to **Edit + Manage**
  (View / direct Delete removed; delete is reached through the Manage radio popup).
  - Editing a cashier updates FN / LN / email and branch assignment.

### Changed (deletion semantics — please read)

- **Branch cascade delete**: A raw branch delete was impossible while the branch was referenced
  by the `BranchWideOfferBranches` junction (`RESTRICT`) and would have been surprising elsewhere.
  The new cascade **deletes** the branch's `BranchInventoryItem` rows and `BranchWideOfferBranches`
  junction rows, then **orphans** (SET NULL) `User.branchId` and `Transaction.branchId`. The
  `BranchWideOffer` records themselves are preserved.
- **Cashier / manager / subscriber account delete**: Deleting an account only deletes the `User`
  row. Their historic transactions are preserved — the DB `SET NULL`s `Transaction.userId`, so
  transactions are not cascade-deleted.
- **Deactivated accounts** are now rejected at login (previously only `UNVERIFIED` accounts were
  blocked, which made deactivation meaningless).

### Backend endpoints added (`/api/v1/registration`)

| Method | Endpoint | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/businesses/:businessId` | SUPER ADMIN | Single business (edit/delete prefill) |
| PATCH | `/businesses/:businessId` | SUPER ADMIN | Update name/location |
| DELETE | `/businesses/:businessId` | SUPER ADMIN | Delete business (no cascade) |
| GET | `/branches/:branchId` | HQ ADMIN | Single branch (edit/delete prefill) |
| PATCH | `/branches/:branchId` | HQ ADMIN | Update location/account limit |
| DELETE | `/branches/:branchId` | HQ ADMIN | Cascade delete (see above) |
| GET | `/subscribers/:userId` | SUPER ADMIN | Single subscriber |
| GET | `/subscribers/:userId/delete-context` | SUPER ADMIN | Account + remaining-subscriber count |
| PATCH | `/subscribers/:userId` | SUPER ADMIN | Update subscriber |
| DELETE | `/subscribers/:userId` | SUPER ADMIN | Delete subscriber |
| GET | `/managers/:userId` (+ `/delete-context`) | HQ ADMIN | Single manager |
| PATCH | `/managers/:userId` | HQ ADMIN | Update manager (business-scoped) |
| DELETE | `/managers/:userId` | HQ ADMIN | Delete manager |
| GET | `/cashiers/:userId` | BRANCH MANAGER | Single cashier |
| PATCH | `/cashiers/:userId` | BRANCH MANAGER | Update cashier (business-scoped) |
| DELETE | `/cashiers/:userId` | BRANCH MANAGER | Delete cashier |
| PATCH | `/account/:userId/status` | all admins | Deactivate / reactivate below-tier account |
