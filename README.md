# WiFiPro — Hotspot Business Management

WiFiPro is a full-stack hotspot management MVP for Kenyan Wi-Fi operators. It combines React, TypeScript, Vite, Tailwind, Zustand, Express, MySQL/MariaDB and session-cookie authentication.

## What's working

- Owner, Manager, Cashier and Support login, protected dashboard routes and server-side role checks.
- Create/edit/suspend customers; create, edit, activate and disable Wi-Fi packages.
- Create pending payments and record verified cash/manual M-Pesa receipts. Confirmations and subscriptions are transactional; duplicate receipts are rejected, a repeated confirmation is safe, and renewals extend existing paid periods.
- Generate cryptographically random, expiring, one-use vouchers. Redeem as staff or on the public `/portal` page, creating an access entitlement in the database.
- Register routers and save business / network / notification preferences.
- Revenue dashboard, payment history and downloadable reports based on persisted data, excluding demo / Daraja sandbox payments from real totals.
- Optional Daraja **sandbox** STK Push adapter and verified callback handling (no automatic retries, no production money transfers).
- Optional RouterOS v7 HTTPS REST status/active-session check and explicit session disconnect (off by default). Inventory changes alone do not change a device.

## Local setup (Windows Git Bash)

### 1. Install dependencies

Use a recent Node.js release compatible with the lockfiles (Node 24 recommended) and MySQL 8 or MariaDB 11. Create a new development database, or back up your existing WiFiPro database first. Setup is additive: no tables are dropped and no existing rows are seeded over.

```bash
npm ci
cd server
npm ci
cp .env.example .env  # only if you do not already have server/.env
```

In MySQL Workbench (or your MySQL administrator client), create a database and an application user. Choose your own password locally:

```sql
CREATE DATABASE IF NOT EXISTS wifipro CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS 'wifipro_app'@'localhost' IDENTIFIED BY 'replace-with-your-own-long-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON wifipro.* TO 'wifipro_app'@'localhost';
```

Edit **server/.env** with your own DB settings. Generate a fresh JWT signing secret locally: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Never paste real passwords or tokens into chat or GitHub. Keep `NODE_ENV=development`, `PORT=5000`, `CLIENT_URL=http://localhost:5173`, and `HOST=127.0.0.1` for local work. Set `VITE_API_URL=` in a root-local .env if necessary so the frontend uses Vite's same-origin proxy.

### 2. Create the initial Owner (skip if you already have a working account)

From the server folder in Git Bash, set temporary environment variables for your account:

```bash
export ADMIN_NAME="Your Name"
export ADMIN_EMAIL="your-own-email@example.com"
read -s -p "Choose a password (12+ characters): " ADMIN_PASSWORD; echo
export ADMIN_PASSWORD
npm run create-admin
unset ADMIN_PASSWORD ADMIN_NAME ADMIN_EMAIL
```

The command initializes missing tables and creates only the requested owner. A duplicate email does not reset an existing password.

### 3. Run the app

Terminal 1 (server directory): `npm run dev`

Terminal 2 (project root): `npm run dev`

Open http://localhost:5173, log in with your Owner account, and create real records. The public voucher page is http://localhost:5173/portal. The database health check is http://localhost:5000/api/health/db.

Try: add customer → create package → create pending cash payment → verify receipt and confirm → see paid subscription → create voucher → redeem it for a different customer → see persisted records after reload.

### 4. Build and test

```bash
npm run build
npm run lint
cd server
npm run build
```

To run the integration suite against a **disposable local** SQL server, set `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASSWORD` in your shell and run `npm test` in the server folder. The test creates and drops a randomly named `wifipro_test_...` database, so use a dedicated test account with permissions on that prefix only, not a production database. It tests real authentication/RBAC, origin protection, CRUD, duplicate receipts and idempotency, renewal scheduling, voucher redemption, settings and persistence after an API restart.

For a same-origin built deployment, unset any frontend API URL override and run `npm run build` in the root, then `npm run build && npm start` in server. Set `CLIENT_URL` to the actual browser origin. Production must run behind HTTPS (secure cookies) with a strong fresh signing secret, rate limiting, backups, a constrained database account, and no demo payments. No hosting or production setup is performed by this repository.

## Optional integrations

### Daraja (Safaricom M-Pesa Express sandbox)

Create your own developer sandbox app at https://developer.safaricom.co.ke/ and obtain the test consumer key/secret, passkey and shortcode. Set the server-side `MPESA_MODE=sandbox`, credentials and `MPESA_CALLBACK_URL=https://your-test-https-origin` (base origin, no path). The server creates a unique secret callback path for each checkout. It uses the sandbox host only. In Payments choose **Daraja sandbox (test only)**. Activation requires a matching checkout ID, successful provider status query, callback amount/phone match and receipt; the provider result must agree before confirming. If a request times out, check the sandbox portal before retrying. These funds are not counted as business revenue.

Manual M-Pesa records require the staff member to verify the actual receipt in the merchant account before confirming; a receipt code by itself is not independent payment verification. Cash and manual receipt confirmation do not initiate an external transaction. Never enter live credentials in a sandbox configuration. Real-money production integration requires merchant onboarding, a public TLS endpoint, end-to-end reconciliation, financial/security review and explicit testing on the merchant account.

Docs: https://developer.safaricom.co.ke/apis/MpesaExpressSimulate and https://developer.safaricom.co.ke/apis/MpesaExpressQuery.

### RouterOS v7

Register a router inventory record first. On a router you administer, enable HTTPS REST (`www-ssl`), use a valid trusted TLS certificate and a dedicated least-privilege REST account limited to the management host. Set `ROUTEROS_ROUTER_ID` to the inventory ID, `ROUTEROS_URL=https://router-host`, username and password privately in server/.env. Check live in Routers to read firmware, uptime and active hotspot sessions. TLS verification remains enabled; for a private certificate authority configure Node's trusted CA via NODE_EXTRA_CA_CERTS. Disconnection is disabled unless `ROUTEROS_ALLOW_DISCONNECT=true`; use the explicit confirmation only on your own hotspot. Router addresses entered in the UI are never used as arbitrary outbound URLs.

Docs: https://help.mikrotik.com/docs/spaces/ROS/pages/47579162/REST+API and https://help.mikrotik.com/docs/spaces/ROS/pages/56459266/HotSpot+-+Captive+portal.

### Remaining production rollout

The public portal records entitlements; it does **not** yet authenticate a device on a physical hotspot. Actual access control, RADIUS/HotSpot authentication, bandwidth/device-limit enforcement, revocation on expiry, and notifications need a configured network and external delivery service. Router lookup/disconnection and Daraja sandbox require your own service credentials and live hardware/sandbox testing. Do not treat this management MVP as a deployed production hotspot. No live payment, SMS or router command has been sent by the tests.

## Repository security

The previous repository tracked a root `.env`. Ignore it and remove it from Git's index while preserving your local configuration:

```bash
git rm --cached --ignore-unmatch .env
```

If the file ever included a credential or key, rotate it now; removing a file in a new commit does not erase earlier Git history. Do not commit `server/.env`, generated `dist/`, `node_modules/` or credentials. Back up any existing data, use test credentials in test environments, and review changed files before pushing.

## Project structure

- `src/pages`: React management dashboard and public portal.
- `src/services` / `src/store`: authenticated API client and synchronized business state.
- `server/src/config/schema.ts`: additive SQL schema initialization.
- `server/src/routes`: authentication, customer, management and portal endpoints.
- `server/src/services/operations.ts`: validated transactional billing/voucher logic.
- `server/src/services/daraja.ts` / `routeros.ts`: optional external adapters.
- `server/test/integration.mjs`: disposable SQL integration test.
