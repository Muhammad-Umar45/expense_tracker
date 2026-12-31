# Deployment

Merging to `main` runs `.github/workflows/deploy.yml`: test, build, then tell Render to
deploy that commit. Check the result in the Render dashboard.

## One-time setup

### 1. Database (MongoDB Atlas)
1. At mongodb.com/atlas, create a **Free** cluster.
2. Add a database user with a long, random password.
3. Under **Network Access**, allow `0.0.0.0/0`, so the password is what protects the database.
4. Copy the Node.js connection string, put in the password, and add `/expense_tracker`
   just before the `?`.

### 2. Web service (Render)
1. At render.com, sign in with GitHub and choose **New > Web Service**, then this repository.
2. Use these settings:

| Setting | Value |
|---|---|
| Branch | `main` |
| Runtime | Node |
| Build command | `npm --prefix server ci --omit=dev && npm --prefix client ci --include=dev && npm run build` |
| Start command | `npm start` |
| Instance type | Free |
| Health check path | `/api/health` |
| Auto-Deploy | Off (GitHub Actions starts deployments) |

3. Add these environment variables:

| Name | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | the Atlas connection string |
| `SESSION_SECRET` | a new random value |
| `MFA_ENCRYPTION_KEY` | a new random value, 64 hex characters |

Make each random value with:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

4. In the service's **Settings**, copy the **Deploy Hook** URL.

### 3. GitHub
Under **Settings > Secrets and variables > Actions**, add the secret
`RENDER_DEPLOY_HOOK_URL` with that URL.

## Free tier
The service sleeps when idle, so open it a few minutes before a demo.
