# Design

## Architecture
```mermaid
flowchart LR
  U[Browser: React app] -->|HTTPS| A[Render: Express API + built React files]
  A --> D[(MongoDB Atlas)]
  P[Authenticator app] -. 6-digit code typed by user .-> U
  G[GitHub Actions] -->|deploy on merge to main| A
```

## Screens
```
Sign up              Set up MFA           Log in (step 1)
+---------------+    +---------------+    +---------------+
| Email         |    |   [QR code]   |    | Email         |
| Password      |    | 6-digit code  |    | Password      |
| [Create]      |    | [Confirm]     |    | [Next]        |
+---------------+    +---------------+    +---------------+

Log in (step 2)      Dashboard
+---------------+    +----------------------------------+
| 6-digit code  |    | This month: total      [Log out] |
| [Verify]      |    | Amount Category Date Note [Add]  |
+---------------+    | list of expenses        [Delete] |
                     +----------------------------------+
```

## Data collections
**users**
| Field | Type | Notes |
|---|---|---|
| email | string | unique, lower case |
| passwordHash | string | bcrypt, never the plain password |
| mfaSecret | string | encrypted before saving |
| mfaEnabled | boolean | true after the first correct code |
| monthlyBudget | integer | in paisa, 0 when not set |
| role | string | customer, support_admin or super_admin |
| status | string | active or suspended |
| mfaLastStep | number | time period of the last code used |
| createdAt | date | |

**expenses**
| Field | Type | Notes |
|---|---|---|
| userId | ObjectId | owner; every query filters on it |
| amount | integer | in paisa, to avoid rounding errors |
| category | string | food, transport, study, bills, other |
| date | date | |
| note | string | optional, max 200 characters |

**sessions**: created and expired by the session store.

## Security rules
- A correct password only marks the session as "waiting for code".
- Expense routes require a session that has passed both steps.
- Login and code attempts are rate limited.
- Secrets live in Render environment variables, never in the repo.
