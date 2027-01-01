# Expense Tracker

A MERN web app for recording personal spending, with multi-factor authentication.

**Live app:** https://expense-tracker-baw7.onrender.com

## Features
- Sign-up and login with a password and an authenticator app code
- Add, edit and delete expenses
- Monthly budget with a progress bar
- Spending by category and over six months
- Search, filter by category and download as CSV
- Free and Pro plans with a monthly limit and a pricing page (no online payment yet)
- Admin panel: suspend or activate users, manage plans and prices, and see an audit log
- Sidebar layout that also works on phones

## Documents
- [Plan and user stories](docs/user-stories.md)
- [Design](docs/design.md)
- [Manual test checklist](docs/manual-tests.md)
- [Deployment](docs/deployment.md)

## Project layout
| Folder | Contents |
|---|---|
| `client/` | React frontend (Vite) |
| `server/` | Express backend and MongoDB models |
| `docs/` | Plan, design, tests and deployment |

## Running locally
Needs Node.js 22.9 or newer, and MongoDB (local or hosted).

```bash
npm run install-all
cp server/.env.example server/.env   # then check MONGODB_URI
npm test
npm run build
npm start                            # http://localhost:3000
```

While developing, run `npm start` in one terminal and `npm --prefix client run dev` in another.

## Hosting
Render, MongoDB Atlas and GitHub Actions. See [docs/deployment.md](docs/deployment.md).

## AI tools used
| Tool | Used for |
|---|---|
| Claude | Planning, documents, most of the application code, tests, deployment pipeline and debugging help |
