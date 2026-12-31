# Expense Tracker

A MERN web app for recording personal spending, with multi-factor authentication.

**Status:** sign-up, MFA login and expenses work. Deployment is being set up.

## Documents
- [Plan and user stories](docs/user-stories.md)
- [Design](docs/design.md)

## Project layout
| Folder | Contents |
|---|---|
| `client/` | React frontend (Vite) |
| `server/` | Express backend and MongoDB models |
| `docs/` | Plan and design |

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
| Claude | Planning, first drafts of the documents and project skeleton |
