# Expense Tracker

A MERN web app for recording personal spending, protected by a password and an authenticator app code. It has Free and Pro plans and an admin panel for the operator.

**Live app:** https://expense-tracker-baw7.onrender.com (free hosting: the first request after an idle period is slow)

## Table of contents

1. [Project overview](#1-project-overview)
2. [Features and functionality](#2-features-and-functionality)
3. [Technology stack](#3-technology-stack)
4. [System architecture](#4-system-architecture)
5. [Database design](#5-database-design)
6. [Backend and API reference](#6-backend-and-api-reference)
7. [Frontend](#7-frontend)
8. [Security](#8-security)
9. [Deployment and infrastructure](#9-deployment-and-infrastructure)
10. [Installation and local setup](#10-installation-and-local-setup)
11. [API examples and data flow](#11-api-examples-and-data-flow)
12. [Testing and quality assurance](#12-testing-and-quality-assurance)
13. [Project structure](#13-project-structure)
14. [Troubleshooting](#14-troubleshooting)
15. [Future improvements](#15-future-improvements)
16. [Contributors and acknowledgements](#16-contributors-and-acknowledgements)
17. [License](#17-license)

## 1. Project overview

### Abstract
Users create an account, set up time-based one-time passwords (TOTP), then record expenses. The app shows monthly totals, a budget, category and six-month charts, and exports to CSV. A React single-page app talks to an Express REST API that stores data in MongoDB. Both are served by one Node.js process.

### Background and problem statement
Students often lose track of where their money goes. Notes and memory are unreliable, and spending data is private, so it needs more protection than a password alone.

### Objectives
- Give individuals a simple, private record of their expenses.
- Require two factors before any data is reachable.
- Keep each user's data separate.
- Offer a subscription model that the operator can manage.
- Ship through a tested, automated pipeline.

### Scope

| In scope | Not implemented |
|---|---|
| Individual accounts with mandatory MFA | Company or team workspaces |
| Expenses, budget, charts, CSV export | Income tracking, receipts, other currencies |
| Free and Pro plans assigned by an admin | Online payments, invoices, automatic renewal |
| Admin panel with roles and audit log | Password reset, MFA recovery, account deletion |

### Users and use cases

| User | Use cases |
|---|---|
| Visitor | Read pricing, sign up |
| Customer | Record and review spending, set a budget, export a month |
| Support admin | View accounts, counts and the audit log |
| Super admin | Also suspend or activate accounts, assign plans, edit prices and limits |

### Highlights
- A correct password alone gives no access to data.
- Amounts are stored as whole paisa, which avoids decimal rounding errors.
- Suspension takes effect on the user's next request.
- Admin endpoints never return passwords, MFA secrets or expenses.
- Plan limits are enforced by the server, not only by the interface.

## 2. Features and functionality

| Module | Depends on |
|---|---|
| Accounts and MFA | Sessions, `users` |
| Expenses, budget, charts, export | Accounts; expense creation also depends on Plans |
| Plans | `plans`, `users`, `expenses` |
| Administration | Accounts, roles, Plans, `auditlogs` |

### 2.1 Accounts and MFA

| Feature | Why | How it works | Code |
|---|---|---|---|
| Sign-up | Create a private account | `POST /api/auth/register` checks the email and an 8 to 72 character password, stores a bcrypt hash and starts a 5-minute pending session | `AuthForm.jsx`, `routes/auth.js` |
| Login step 1 | Check the password | `POST /api/auth/login` compares the hash and starts a pending session | `AuthForm.jsx`, `routes/auth.js` |
| MFA setup | Enrol a phone | `POST /api/mfa/setup` creates a secret, stores it encrypted and returns a QR code | `MfaStep.jsx`, `routes/mfa.js` |
| Login step 2 | Prove possession of the phone | `POST /api/mfa/verify` checks the 6-digit code, refuses reuse and starts a logged-in session | `MfaStep.jsx`, `routes/mfa.js` |
| Timeouts | Limit unattended sessions | 30 minutes without activity when logged in; the code step has a 5-minute browser cookie | `app.js`, `routes/auth.js` |
| Logout | End access | `POST /api/auth/logout` destroys the session and clears the cookie | `App.jsx` |

### 2.2 Expenses

| Feature | Why | How it works | Code |
|---|---|---|---|
| Add and edit | Record spending | `POST` and `PUT /api/expenses` validate amount, category, date and note | `ExpenseForm.jsx`, `routes/expenses.js` |
| Delete | Remove mistakes | Two-step confirm, then `DELETE /api/expenses/:id` | `ExpenseList.jsx` |
| Monthly list | Review a month | `GET /api/expenses?month=YYYY-MM` returns the items and their total, grouped by day in the browser | `Dashboard.jsx`, `ExpenseList.jsx` |
| Budget | Warn before overspending | One monthly amount on the user record. The bar turns amber at 80% and red above 100% | `Budget.jsx`, `routes/budget.js` |
| Category chart | See where money went | Calculated in the browser from the month's list | `Charts.jsx` |
| Six-month trend | Compare months | `GET /api/expenses/trend`. Selecting a column opens that month | `Charts.jsx` |
| Search and filter | Find an expense | In the browser, over the loaded month (note and category) | `ExpenseList.jsx` |
| CSV export | Use data elsewhere | Built in the browser from the shown rows, UTF-8 with BOM, guarded against spreadsheet formulas | `csv.js` |

### 2.3 Plans and subscriptions

| Plan | Default price | Default limit |
|---|---|---|
| Free | Rs 0 | 50 new expenses a month |
| Pro | Rs 500 a month | No limit |

- A super admin can change the Pro price and both limits. The Free price is always 0. Edited values are stored in `plans`; otherwise the defaults in `utils/plans.js` apply.
- Before creating an expense, the server counts the user's expenses **created** in the current calendar month (UTC). Over the limit it answers `403`. Editing and viewing are never blocked, and deleting an expense frees its place.
- Pro is given for 1 or 12 months. Renewing early adds to the remaining time. After the end date the account is treated as Free, with no scheduled job.
- `/pricing` is public. The dashboard shows current usage (`GET /api/account`).
- There is no online payment. The pricing page asks users to contact support.

### 2.4 Administration (`/admin`)

| Feature | Who | How it works |
|---|---|---|
| User counts and list | Support and super admin | Totals for all accounts; the newest 200 are listed |
| Search by email | Support and super admin | In the browser, over the listed accounts |
| Suspend and activate | Super admin | `PATCH /api/admin/users/:id/status`. You cannot change your own status |
| Assign plan | Super admin | `PATCH /api/admin/users/:id/plan` |
| Edit plans | Super admin | `PUT /api/admin/plans/:key` |
| Audit log | Support and super admin | Newest 100 entries. Status, plan and price changes are recorded |

Admin roles are granted only by a command-line script (see [section 10](#10-installation-and-local-setup)).

## 3. Technology stack

| Area | Technology | Role and reason |
|---|---|---|
| Frontend | React 19 | Component-based single-page interface |
| | Vite 8 with `@vitejs/plugin-react` | Development server with API proxy, production build |
| | Plain CSS, Fontsource (Figtree, Bricolage Grotesque) | Styling with self-hosted fonts |
| Backend | Node.js 22.9 or newer | Runtime |
| | Express 5 | REST API and static file serving |
| Database | MongoDB with Mongoose 9 | Document storage with schema validation |
| Sessions | express-session, connect-mongo | Server-side sessions that survive restarts |
| Authentication | bcryptjs | Password hashing |
| | otpauth, qrcode | TOTP codes and the enrolment QR code |
| | Node `crypto` (AES-256-GCM) | Encrypts MFA secrets |
| API protection | express-rate-limit | Slows password and code guessing |
| Integrations | Authenticator apps (TOTP standard) | No third-party API is called by the server |
| Hosting | Render (web service), MongoDB Atlas | Managed free tiers |
| CI/CD | GitHub Actions | Tests and builds, then triggers deployment |
| Testing | Jest, Supertest | API tests |
| Monitoring and logging | Console output, `/api/health` | No external monitoring service |

## 4. System architecture

### 4.1 High-level architecture
```mermaid
flowchart LR
  B["Browser: React app"] -->|HTTPS| R["Render web service: Express API and built React files"]
  R -->|Mongoose| M[("MongoDB Atlas")]
  P["Authenticator app"] -. "user types the 6-digit code" .-> B
  G["GitHub Actions"] -->|deploy hook| R
```

### 4.2 Frontend and backend
```mermaid
flowchart TB
  subgraph Client["client/ (React)"]
    App --> AuthLayout --> AuthForm & MfaStep
    App --> Pricing
    App --> Home --> Shell
    Home --> Dashboard & Admin
    Dashboard --> C["ExpenseForm, ExpenseList, Budget, Charts, PlanUsage"]
  end
  Client -->|"api.js (fetch, JSON)"| Server
  subgraph Server["server/src (Express)"]
    S["session middleware"] --> Rt["routes: auth, mfa, account, expenses, budget, plans, admin"]
    Rt --> MW["requireAuth, requireRole, requirePasswordStep"]
    Rt --> U["utils: encrypt, plans"]
    Rt --> Md["models: User, Expense, Plan, AuditLog"]
  end
```

Route handlers hold the business logic. There is no separate controller layer.

### 4.3 Request lifecycle
```mermaid
sequenceDiagram
  participant B as Browser
  participant E as Express
  participant S as Session store
  participant D as MongoDB
  B->>E: POST /api/expenses with sid cookie
  E->>E: express.json parses the body
  E->>S: load session
  E->>D: requireAuth loads the user
  E->>E: validate fields
  E->>D: count this month's expenses and read plans
  alt limit reached
    E-->>B: 403 error
  else allowed
    E->>D: insert expense
    E->>S: save session
    E-->>B: 201 expense and refreshed cookie
  end
```

### 4.4 Authentication and authorization
```mermaid
flowchart TD
  A["Register or log in with password"] -->|valid| P["Pending session (pendingUserId)"]
  A -->|invalid or suspended| X["401 or 403"]
  P --> E{"MFA already enabled?"}
  E -->|no| Q["Setup: show QR code"] --> V["Verify 6-digit code"]
  E -->|yes| V
  V -->|"wrong or reused"| P
  V -->|correct| F["New session (userId)"]
  F --> RA{"requireAuth: user exists and is active?"}
  RA -->|no| X
  RA -->|yes| RR{"Admin route?"}
  RR -->|no| OK["Own data only"]
  RR -->|yes| RO{"requireRole passes?"}
  RO -->|no| F403["403"]
  RO -->|yes| AD["Admin action"]
```

### 4.5 Data flow
```mermaid
flowchart LR
  U((User)) --> Forms["React forms"] --> API["Express routes"]
  API --> users[(users)]
  API --> expenses[(expenses)]
  API --> plans[(plans)]
  API --> audit[(auditlogs)]
  API <--> sessions[(sessions)]
  expenses --> View["List, totals, charts"] --> CSV["CSV file on the user's device"]
```

## 5. Database design

MongoDB, connected through Mongoose using `MONGODB_URI`. The database name comes from the connection string; without one MongoDB uses `test`. `_id` (ObjectId) is each collection's primary key. MongoDB has no enforced foreign keys.

```mermaid
erDiagram
  USERS ||--o{ EXPENSES : "owns (userId)"
  PLANS |o--o{ USERS : "matched by key, no reference"
  USERS |o--o{ AUDITLOGS : "recorded by email, no reference"
  USERS {
    ObjectId _id PK
    string email UK
    string passwordHash
    string mfaSecret
    boolean mfaEnabled
    string role
    string status
    string plan
    date planExpiresAt
    number monthlyBudget
    number mfaLastStep
    date createdAt
    date updatedAt
  }
  EXPENSES {
    ObjectId _id PK
    ObjectId userId FK
    number amount
    string category
    date date
    string note
    date createdAt
    date updatedAt
  }
  PLANS {
    ObjectId _id PK
    string key UK
    number price
    number expenseLimit
  }
  AUDITLOGS {
    ObjectId _id PK
    string actorEmail
    string action
    string targetEmail
    date createdAt
  }
```

### `users`
| Field | Type | Rules |
|---|---|---|
| `email` | String | Required, unique index, lower case, trimmed |
| `passwordHash` | String | Required, excluded from queries by default |
| `mfaSecret` | String | Encrypted, excluded by default |
| `mfaEnabled` | Boolean | Default `false` |
| `role` | String | `customer` (default), `support_admin`, `super_admin` |
| `status` | String | `active` (default), `suspended` |
| `plan` | String | `free` (default), `pro` |
| `planExpiresAt` | Date | Set for Pro |
| `monthlyBudget` | Number | Paisa, default 0 (not set) |
| `mfaLastStep` | Number | Time step of the last accepted code |
| `createdAt`, `updatedAt` | Date | Automatic |

### `expenses`
| Field | Type | Rules |
|---|---|---|
| `userId` | ObjectId (User) | Required, indexed |
| `amount` | Number | Required, whole paisa, at least 1 |
| `category` | String | Required: `food`, `transport`, `study`, `bills`, `other` |
| `date` | Date | Required, default now |
| `note` | String | Optional, trimmed, up to 200 characters |
| `createdAt`, `updatedAt` | Date | Automatic |

### `plans`
| Field | Type | Rules |
|---|---|---|
| `key` | String | Required, unique: `free`, `pro` |
| `price` | Number | Required, paisa, 0 or more |
| `expenseLimit` | Number | Required, 0 or more (0 = no limit) |

### `auditlogs`
| Field | Type | Rules |
|---|---|---|
| `actorEmail` | String | Required |
| `action` | String | `suspended`, `activated`, `gave Pro to`, `removed Pro from`, `changed the settings of` |
| `targetEmail` | String | Required: an email or a plan name |
| `createdAt` | Date | Automatic; no `updatedAt` |

### `sessions`
Created and expired by `connect-mongo`. If the database is not connected at startup, sessions are kept in memory.

### How data is accessed

| Operation | Behaviour |
|---|---|
| Create | Expense owner is taken from the session, never from the request |
| Read | Expense queries filter on `userId` |
| Update | `findOneAndUpdate` with both `_id` and `userId`; plan edits are upserts |
| Delete | Only expenses can be deleted, with both `_id` and `userId` |

## 6. Backend and API reference

### Startup and configuration
`server/src/index.js` checks `MFA_ENCRYPTION_KEY`, connects to MongoDB, creates the session store and listens on `PORT` (default 3000). `server/src/app.js` builds the Express app: JSON parsing, health check, sessions, routers, JSON `404` for unknown API paths, static files from `client/dist`, and the error handler. A failed database connection is logged and the server still starts.

| Layer | Files |
|---|---|
| Routes (with business logic) | `routes/*.js` |
| Service logic | `utils/plans.js` (plans and usage), `utils/encrypt.js` |
| Models | `models/*.js` |
| Middleware | `middleware/requireAuth.js`, `middleware/requireRole.js`, `requirePasswordStep` in `routes/mfa.js` |
| Script | `scripts/make-admin.js` |

### Responses, errors, validation and logging
- Success responses are JSON objects. Errors are `{ "error": "message" }`.
- `400` invalid input, `401` not logged in, `403` not allowed or over limit, `404` not found, `409` conflict, `429` rate limited, `500` server error (`Something went wrong`).
- Each route validates types and formats; Mongoose schemas add a second layer.
- Server errors are written with `console.error`. There is no request logging.

### Endpoints

"Session" means logged in with both factors. "Pending" means the password step is done.

| Method | Endpoint | Description | Authentication | Request body / parameters | Response |
|---|---|---|---|---|---|
| GET | `/api/health` | Server and database status | None | None | `{status, database}` |
| POST | `/api/auth/register` | Create account | None | `{email, password}` | `201 {status}` |
| POST | `/api/auth/login` | Password step | None | `{email, password}` | `{status}` |
| GET | `/api/auth/me` | Session state | None | None | `{status}` |
| POST | `/api/auth/logout` | Log out | None | `{}` | `{status: "anonymous"}` |
| POST | `/api/mfa/setup` | Start enrolment | Pending | `{}` | `{qrCode, secret}` |
| POST | `/api/mfa/verify` | Check code | Pending | `{code}` | `{status: "authenticated"}` |
| GET | `/api/account` | Account and usage | Session | None | `{email, role, plan, planExpiresAt, used, limit}` |
| GET | `/api/expenses` | One month | Session | `?month=YYYY-MM` | `{expenses, total}` |
| GET | `/api/expenses/trend` | Six months | Session | `?month=YYYY-MM` | `{months: [{month, total}]}` |
| POST | `/api/expenses` | Add | Session | `{amount, category, date, note?}` | `201 {expense}` |
| PUT | `/api/expenses/:id` | Edit | Session | `{amount, category, date, note?}` | `{expense}` |
| DELETE | `/api/expenses/:id` | Delete | Session | `id` | `{deleted: true}` |
| GET | `/api/budget` | Read budget | Session | None | `{budget}` (paisa) |
| PUT | `/api/budget` | Set or remove | Session | `{amount}` (`""` removes) | `{budget}` |
| GET | `/api/plans` | Plans and prices | None | None | `{plans: [{key, name, price, expenseLimit}]}` |
| GET | `/api/admin/users` | Accounts and counts | Support or super admin | None | `{users, counts}` |
| PATCH | `/api/admin/users/:id/status` | Suspend or activate | Super admin | `{status}` | `{status}` |
| PATCH | `/api/admin/users/:id/plan` | Assign plan | Super admin | `{plan, months}` (`months` 1 or 12 for Pro) | `{plan, planExpiresAt}` |
| PUT | `/api/admin/plans/:key` | Edit plan | Super admin | `{price, expenseLimit}` as strings, price in rupees | `{price, expenseLimit}` in paisa |
| GET | `/api/admin/audit` | Audit log | Support or super admin | None | `{entries}` |

## 7. Frontend

### Pages and routing
There is no router library. `App.jsx` and `Home.jsx` read `window.location.pathname`, and links load a new page. Express returns `index.html` for non-API paths.

| Path | Logged out | Logged in |
|---|---|---|
| `/` | Login and sign-up | My expenses |
| `/pricing` | Public pricing | Plans inside the app |
| `/admin` | Login, then the panel | Admin panel, or an access message |

### Components and layouts
| Component | Purpose |
|---|---|
| `AuthLayout` | Frame for login, sign-up and MFA |
| `Shell` | Sidebar frame for logged-in pages |
| `AuthForm`, `MfaStep` | The two login steps |
| `Dashboard` | Expenses page; holds month, list and editing state |
| `ExpenseForm`, `ExpenseList` | Add, edit, list, search, export |
| `Budget`, `Charts`, `PlanUsage` | Summaries |
| `Admin`, `Pricing` | Admin panel and plans |

### State, API access and errors
- State uses React hooks (`useState`, `useEffect`, `useCallback`). There is no state library.
- `api.js` wraps `fetch`, sends JSON and throws on error responses. The `sid` cookie is sent automatically because the API has the same origin.
- `App.jsx` asks `/api/auth/me` on load. A `401` in the dashboard or admin panel returns to login.
- Forms use native constraints (required, type, min, length). The server validates again.
- Pages show loading text, empty-state messages and error alerts.

### Responsive design and UX decisions
- Wide screens (1150px and up) place the add form beside the list.
- At 800px and below the sidebar becomes a top bar; at 600px expense buttons move under each row.
- Delete and suspend need a second click; plan changes ask for confirmation.
- Category and date stay filled after adding, to speed up entry.
- Money is shown as `Rs` with Pakistani number formatting.

## 8. Security

### Implemented
| Mechanism | Detail |
|---|---|
| Passwords | bcrypt, cost 12; 8 to 72 bytes. Unknown emails are compared against a dummy hash to even out timing |
| MFA | Mandatory TOTP, 30-second period, one step of clock tolerance, used codes refused |
| MFA secrets | AES-256-GCM with a 256-bit key from the environment |
| Sessions | Server-side; `sid` cookie is `httpOnly`, `sameSite=lax`, and `secure` in production |
| Session fixation | Session ID is regenerated after the password step and after MFA |
| Authorization | `requireAuth` on data routes, `requireRole` on admin routes, owner filter on expenses |
| Suspension | Checked on each protected request |
| Rate limits | Register and login share 20 requests per 15 minutes per IP; 5 failed code attempts per account per 15 minutes |
| Input | Type and format checks, which also block query objects such as `{"$ne": null}` |
| Secrets | Read from environment variables; `.env` is git-ignored |
| Errors | Internal details are logged, not returned |
| Audit | Admin changes are recorded |

### Not implemented
- No CORS configuration. The app and API share one origin, so none is needed today.
- No CSRF token. Protection relies on the `sameSite` cookie and JSON requests.
- No security headers such as CSP (for example through `helmet`).
- Rate-limit counters are in memory and reset on restart.
- No password reset, recovery codes or encryption-key rotation.

## 9. Deployment and infrastructure

The app runs as **one Render web service** with a **MongoDB Atlas** database. The repository contains no AWS, EC2, NGINX, PM2, systemd or Docker configuration.

```mermaid
flowchart LR
  U["User"] -->|"HTTPS onrender.com"| E["Render HTTPS endpoint"]
  E --> N["Node.js 22: npm start"]
  N --> F["client/dist static files"]
  N --> A["/api routes"]
  A --> DB[("MongoDB Atlas")]
  Dev["Developer"] -->|pull request| GH["GitHub"]
  GH -->|"CI: test and build"| GH
  GH -->|"merge to main: test, build, deploy hook"| N
```

### Service settings
These are the values in [docs/deployment.md](docs/deployment.md). They are set in the Render dashboard, not in a file in this repository.

| Setting | Value |
|---|---|
| Runtime | Node, `NODE_VERSION=22` |
| Build command | `npm --prefix server ci --omit=dev && npm --prefix client ci --include=dev && npm run build` |
| Start command | `npm start` |
| Instance type | Free |
| Health check path | `/api/health` |
| Auto-deploy | Off |

- **Domain and HTTPS:** the service uses its `onrender.com` address, with HTTPS ended by the platform. The app trusts one proxy in production. No custom domain or DNS is configured in the repository.
- **Database:** Atlas free cluster. The documented network rule allows `0.0.0.0/0`, so the database password is the protection.
- **Production variables:** `NODE_ENV`, `NODE_VERSION`, `MONGODB_URI`, `SESSION_SECRET`, `MFA_ENCRYPTION_KEY`. Render provides `PORT`.
- **GitHub secret:** `RENDER_DEPLOY_HOOK_URL`.

### From code to production
1. Create a branch and open a pull request into `main`.
2. `ci.yml` installs, tests and builds.
3. After review, merge.
4. `deploy.yml` repeats those checks, then calls the Render deploy hook with the commit SHA. It can also be run by hand.
5. Render builds and starts the new version.
6. Check `/api/health` and the Render dashboard. A green workflow means Render accepted the request, not that the deploy finished.

### Restart and logs
Restart or redeploy from the Render dashboard, where the service logs also appear. Sessions survive restarts when stored in MongoDB.

## 10. Installation and local setup

**Prerequisites:** Git, Node.js 22.9 or newer with npm, MongoDB (local or Atlas), and an authenticator app.

```bash
git clone https://github.com/Muhammad-Umar45/expense_tracker.git
cd expense_tracker
npm run install-all
cp server/.env.example server/.env
```

Edit `server/.env`:

```dotenv
PORT=3000
MONGODB_URI=<your-mongodb-connection-string>
SESSION_SECRET=<long-random-text>
MFA_ENCRYPTION_KEY=<64-hex-characters>
```

Generate a random value:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

No migrations or seed data are needed; MongoDB creates collections on first use.

| Task | Command |
|---|---|
| Run tests | `npm test` |
| Build the frontend | `npm run build` |
| Start (API and built frontend) | `npm start`, then open http://localhost:3000 |
| Frontend with hot reload | `npm start` in one terminal, `npm --prefix client run dev` in another, then open the address Vite prints |

The server has no auto-reload; restart it after backend changes.

### Create an admin
Sign up in the app and finish MFA setup first. Then, from `server/`:
```bash
node --env-file=.env scripts/make-admin.js you@example.com super_admin
```
Roles: `super_admin`, `support_admin`, `customer` (removes admin access).

## 11. API examples and data flow

**Password step**
```http
POST /api/auth/login
Content-Type: application/json

{ "email": "user@example.com", "password": "<password>" }
```
```json
{ "status": "mfa_required" }
```

**Code step**
```http
POST /api/mfa/verify

{ "code": "123456" }
```
```json
{ "status": "authenticated" }
```

**Add an expense** (the route converts `"250.50"` to `25050` paisa)
```http
POST /api/expenses

{ "amount": "250.50", "category": "food", "date": "2027-01-01", "note": "Lunch" }
```
```json
{
  "expense": {
    "_id": "<id>",
    "userId": "<user-id>",
    "amount": 25050,
    "category": "food",
    "date": "2027-01-01T00:00:00.000Z",
    "note": "Lunch",
    "createdAt": "<timestamp>",
    "updatedAt": "<timestamp>",
    "__v": 0
  }
}
```

**Read a month:** `GET /api/expenses?month=2027-01` returns `{ "expenses": [...], "total": 25050 }`.

**Errors**
```json
{ "error": "Please log in" }
{ "error": "Enter an amount above 0" }
{ "error": "Your Free plan allows 50 new expenses a month. See Plans to upgrade." }
```

After a save, the dashboard reloads the list, trend and plan usage from the server.

## 12. Testing and quality assurance

```bash
npm test          # Jest and Supertest, 57 tests in 8 files
npm run build     # production build check
```

| File in `server/tests/` | Covers |
|---|---|
| `auth.test.js` | Sign-up, login, logout, input and rate limits |
| `mfa.test.js` | Enrolment, codes, reuse, rate limit |
| `session.test.js` | Idle timeout behaviour |
| `expenses.test.js` | Ownership, validation, totals, trend |
| `budget.test.js` | Budget rules |
| `plans.test.js` | Limits, expiry, plan permissions |
| `admin.test.js` | Roles, suspension, counts, safe fields |
| `health.test.js` | Health check and unknown routes |

- These are API-level tests. Database calls are replaced with fakes, so they do not test real MongoDB behaviour.
- There are no separate unit tests and no automated frontend tests.
- No linter, formatter or coverage threshold is configured.
- [docs/manual-tests.md](docs/manual-tests.md) is a 55-step manual checklist; check its Result column for what has been run.

## 13. Project structure

```text
expense_tracker/
├── .github/workflows/     ci.yml (pull requests), deploy.yml (main)
├── client/
│   ├── index.html
│   ├── vite.config.js     dev proxy for /api
│   └── src/
│       ├── components/    Budget, Charts, ExpenseForm, ExpenseList, PlanUsage
│       ├── App, Home, Shell, AuthLayout, AuthForm, MfaStep (.jsx)
│       ├── Dashboard, Admin, Pricing (.jsx)
│       ├── api.js, csv.js, format.js, main.jsx
│       └── styles.css
├── server/
│   ├── .env.example
│   ├── scripts/           make-admin.js
│   ├── src/
│   │   ├── config/        db.js
│   │   ├── middleware/    requireAuth.js, requireRole.js
│   │   ├── models/        User, Expense, Plan, AuditLog
│   │   ├── routes/        account, admin, auth, budget, expenses, mfa, plans
│   │   ├── utils/         encrypt.js, plans.js
│   │   ├── app.js         Express app
│   │   └── index.js       entry point
│   └── tests/
├── docs/                  user stories, design, manual tests, deployment
├── package.json           install-all, build, start, test
└── README.md
```

## 14. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `MFA_ENCRYPTION_KEY must be 64 hex characters` | Set a generated value in `server/.env` or on Render |
| `SESSION_SECRET must be set in production` | Add the variable |
| Health check shows `database: disconnected` | Check `MONGODB_URI`, the password and Atlas Network Access; read the logs |
| `Database names cannot contain the character '.'` | The connection string is malformed around the database name |
| Accounts seem missing | Check the database name in the connection string (`test` if absent) |
| Login does not persist locally | With `NODE_ENV=production` the cookie needs HTTPS; remove it locally |
| "Wrong code" every time | Set the phone and server clocks automatically; delete old authenticator entries |
| "Code already used" | Wait for the next code |
| "Too many wrong codes" or "Too many attempts" | Wait 15 minutes |
| Blank page or missing file on `/` | Run `npm run build` |
| `/api` calls fail in Vite dev mode | Start the server on port 3000 |
| Changing `MFA_ENCRYPTION_KEY` breaks logins | Existing secrets can no longer be decrypted; keep the key unchanged |
| First request to the live site is slow | The free service was asleep |

## 15. Future improvements

These are proposals, **not** existing features.

- Password reset, MFA recovery codes and account deletion.
- Count the monthly limit in the user's time zone instead of UTC.
- Online payments with verified webhooks, invoices and renewal reminders, without storing card data.
- Security headers, CSRF tokens and a shared rate-limit store.
- Pagination and server-side search for the admin panel.
- Frontend tests, real-database integration tests, linting and formatting.
- Client-side routing, structured logging and error monitoring.
- A `render.yaml` file so hosting settings are versioned.

## 16. Contributors and acknowledgements

- **Muhammad Umar** ([@Muhammad-Umar45](https://github.com/Muhammad-Umar45)): project owner and commit author.
- Built as an internship assignment, "Build It, Ship It".
- Thanks to the authors of the open-source libraries listed above.

### AI tools used
| Tool | Used for |
|---|---|
| Claude | Planning, documents, most of the application code, tests, deployment pipeline and debugging help |

## 17. License

The repository has no license file, and no license is declared in its `package.json` files. No license to reuse the code is granted by this repository.
