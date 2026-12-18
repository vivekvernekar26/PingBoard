# PingBoard

**A full-stack MERN website uptime monitor that explains why a site failed.**

Website owners often learn their site is down only when a customer complains. PingBoard checks monitored websites on customizable schedules, tracks response times, SSL certificate expiry, and uptime percentages, and translates HTTP, keyword, and network errors into plain-language next steps.

---

## Features

- **Landing page & authentication:** Public landing page (`/`), JWT-based Sign In / Create Account (`/signin`) with `bcryptjs` password hashing, and a one-click **Demo Account** (`demo@pingboard.app` / `demo1234`) seeded with sample sites.
- **Website management:** Add, edit, and delete monitored websites scoped per user, with frontend and backend validation (`http://` and `https://` only, max 60-character name, per-user duplicate URL protection).
- **Custom check intervals & timeouts:** Configure each site to run every `1`, `5`, or `15` minutes with a `2`–`30` second timeout.
- **On-demand & bulk checks:** **Check now** per site and **Check all now** for all sites, powered by the same checker service as the background scheduler.
- **Status classification:**
  - **Up** (green): HTTP status `< 400`, keyword matched (if configured), and response time `<= 2000 ms`
  - **Slow** (amber): HTTP status `< 400`, keyword matched (if configured), and response time `> 2000 ms`
  - **Down** (red): HTTP status `>= 400`, missing expected keyword, network failure, SSRF block, or timeout
  - **Pending** (grey): Newly added or URL-updated website awaiting its first check
- **Plain-language failure reasons:**
  - `401` -> *"Login required. Check whether this page is public."*
  - `403` -> *"Access refused. The server may be blocking the request."*
  - `404` -> *"Page not found. Check the link."*
  - `5xx` -> *"Server error. Check the application logs."*
  - `ENOTFOUND` -> *"Domain not found. Check the spelling or DNS settings."*
  - `ECONNREFUSED` -> *"Connection refused. Check that the server is running."*
  - `CERT_HAS_EXPIRED` -> *"SSL certificate has expired. Renew it."*
  - `TimeoutError` -> *"No response within \<N\> seconds."*
- **Keyword / content verification:** Optional expected keyword check to catch "200 OK" maintenance or error pages.
- **SSL expiry countdown & warnings:** Inspects HTTPS certificates and warns when `<= 14` days remain.
- **Downtime & recovery webhook alerts:** Sends JSON webhook notifications (Slack/Discord/custom) when a site transitions into `Down` or recovers to `Up`/`Slow`.
- **SSRF protection:** Resolves DNS and blocks loopback, link-local, and private IPv4/IPv6 ranges before outbound checks and webhooks.
- **Search, filter & dark mode:** Search by name/URL, filter by status pills (`All`, `Up`, `Slow`, `Down`, `Pending`), and toggle Light/Dark mode in the header.
- **History, uptime % & response time chart:** Per-website details page (`/websites/:id`) with uptime percentage, SVG response-time trend chart (min/avg/max), and latest 50 check records.

---

## Technologies Used

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router (`react-router-dom` 7) |
| Backend | Node.js 22 (ES Modules), Express 5, `node-cron`, `bcryptjs`, `jsonwebtoken`, `dotenv` |
| Database | MongoDB, Mongoose 9 |
| Linting | `oxlint` (both `client` and `server`) |
| Testing | Node.js built-in test runner (`node --test`) |
| CI/CD | GitHub Actions |

---

## Architecture & Workflows

### System Architecture

```text
React (Vite, port 5173)
  ├── /              Landing page
  ├── /signin        Sign In / Register / Demo Account
  ├── /dashboard     Protected dashboard (polls every 30 s)
  └── /websites/:id  Protected details, SVG chart, 50-check history
        │  REST /api (proxied to port 5000 in dev, Bearer JWT)
        ▼
Express server (port 5000) ──── node-cron scheduler (* * * * *, checks due sites)
        │                                │
        └──────── checker service ───────┴──▶ target websites (SSRF guard + fetch + TLS SSL check)
        │                │
        │                └──▶ notifier (webhook on Down / Recovery transitions)
        ▼
     MongoDB
  ├── users    (name, email, passwordHash)
  ├── websites (userId, config, current status, SSL days, last reason)
  └── checks   (historical records, indexed on { websiteId: 1, checkedAt: -1 })
```

### Uptime Check Workflow (On-Demand & Scheduled)

1. Triggered by `POST /api/websites/:id/check`, `POST /api/websites/check-all`, or every minute by `scheduler.js` (`runScheduledChecks`) for websites whose `checkIntervalMinutes` (`1`, `5`, or `15`) has elapsed.
2. `scheduler.js` uses an `isRunning` lock so overlapping runs are skipped, and runs due checks concurrently with `Promise.allSettled`.
3. `checkUrl(url)` in `server/services/checker.js` validates the target against `assertSafeUrl` (SSRF guard), sends a `fetch` request with `AbortSignal.timeout(timeoutSeconds * 1000)`, and optionally verifies `expectedKeyword`.
4. For `https:` URLs, `checkSslCertificate` inspects the TLS peer certificate and computes `sslDaysRemaining` and `sslWarning`.
5. `runCheck(website)` saves a `Check` record, updates the `Website` document, and calls `sendStatusAlert` if the site transitioned into or recovered from `Down`.

### Data Lifecycle Rules

- **Updating a URL (`PUT /api/websites/:id`):** If the URL changes, all previous `Check` documents for that site are deleted and status + SSL fields reset to `Pending`.
- **Deleting a website (`DELETE /api/websites/:id`):** Deletes both the `Website` document and all associated `Check` documents.
- **Duplicate URLs / Emails:** MongoDB unique index error (`11000`) is mapped to HTTP `409 Conflict` with `{ "message": "..." }`.

### CI/CD Workflow (GitHub Actions)

Defined in `.github/workflows/ci.yml`, triggered on every `push` and `pull_request` to `main` or `master`:

```text
push / pull_request (main, master)
  ├── Job: server (working-directory: server)
  │     ├── actions/checkout@v4 + actions/setup-node@v4 (Node 22, npm cache)
  │     ├── npm ci
  │     ├── npm run lint   (oxlint)
  │     └── npm test       (node --test)
  └── Job: client (working-directory: client)
        ├── actions/checkout@v4 + actions/setup-node@v4 (Node 22, npm cache)
        ├── npm ci
        ├── npm run lint   (oxlint)
        └── npm run build  (vite build)
```

---

## Project Structure

```text
pingboard/
├── .github/workflows/
│   └── ci.yml
├── server/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── websiteController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Check.js
│   │   ├── User.js
│   │   └── Website.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── websiteRoutes.js
│   ├── services/
│   │   ├── checker.js
│   │   ├── notifier.js
│   │   └── scheduler.js
│   ├── tests/checker.test.js
│   ├── utils/
│   │   ├── ssrfGuard.js
│   │   ├── sslCheck.js
│   │   └── validateUrl.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.js
│   │   │   └── websites.js
│   │   ├── components/
│   │   │   ├── Logo.jsx
│   │   │   ├── ResponseTimeChart.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── SummaryBar.jsx
│   │   │   ├── WebsiteCard.jsx
│   │   │   └── WebsiteForm.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Landing.jsx
│   │   │   ├── SignIn.jsx
│   │   │   └── WebsiteDetails.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Setup and Installation

### Prerequisites

- **Node.js** 22 LTS (or current LTS)
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and update values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pingboard
JWT_SECRET=change-this-secret
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

---

## How to Run

Start the backend and frontend in two separate terminals:

```bash
# Terminal 1 — Express API + cron scheduler (port 5000)
cd server
npm run dev
```

```bash
# Terminal 2 — React + Vite dev server (port 5173, proxies /api to 5000)
cd client
npm run dev
```

Open `http://localhost:5173`. Click **Sign in** -> **Continue with Demo Account** (or register your own account).

---

## API Reference

All error responses return `{ "message": "..." }` with status `400`, `401`, `404`, `409`, or `500`. Protected `/api/websites/*` routes require `Authorization: Bearer <token>`.

### Auth

| Method | Route | Request Body | Success Response |
|---|---|---|---|
| `POST` | `/api/auth/register` | `{ "name", "email", "password" }` | `201` `{ token, user }` |
| `POST` | `/api/auth/login` | `{ "email", "password" }` | `200` `{ token, user }` |
| `POST` | `/api/auth/demo` | — | `200` `{ token, user }` |
| `GET` | `/api/auth/me` | — | `200` `{ id, name, email }` |

### Websites & Checks

| Method | Route | Request Body | Success Response |
|---|---|---|---|
| `GET` | `/api/health` | — | `200` `{ "status": "ok" }` |
| `GET` | `/api/websites` | — | `200` Array of user's websites |
| `POST` | `/api/websites` | `{ "name", "url", "checkIntervalMinutes?", "timeoutSeconds?", "expectedKeyword?", "alertWebhookUrl?" }` | `201` Created website |
| `POST` | `/api/websites/check-all` | — | `200` Array of updated websites |
| `GET` | `/api/websites/:id` | — | `200` Website with `uptimePercentage` and `totalChecks` |
| `PUT` | `/api/websites/:id` | `{ "name", "url", ...options }` | `200` Updated website |
| `DELETE` | `/api/websites/:id` | — | `204` No content |
| `POST` | `/api/websites/:id/check` | — | `200` Updated website after check |
| `GET` | `/api/websites/:id/checks` | — | `200` Latest 50 checks (newest first) |

---

## Testing & Verification

Run the same commands used by GitHub Actions CI:

```bash
# Backend lint + unit tests
cd server
npm run lint
npm test

# Frontend lint + production build
cd client
npm run lint
npm run build
```

Verified results:
- `server`: `oxlint` passed (0 warnings, 0 errors across 19 files); `node --test` passed 9/9 tests in `server/tests/checker.test.js` (200 Up, 404 Down, 500 Down, >2000 ms Slow, keyword match/miss, closed-port connection refused, SSRF private-IP block, and input validation).
- `client`: `oxlint` passed (0 warnings, 0 errors across 17 files); `vite build` succeeded.

---

## AI Development Experience with Code0

PingBoard was built and tested using the **Code0 AI IDE** across the full development lifecycle:

1. **Project Setup & Database Models:** Scaffolded the `server` (Express + Mongoose) and `client` (React + Vite) workspaces from `PingBoard-Implementation-Plan.md`, defining `User`, `Website`, and `Check` schemas with proper indexes and validation.
2. **REST API, Auth & Monitoring Features:** Implemented JWT authentication (including the one-click Demo Account), user-scoped website CRUD, custom check intervals/timeouts, keyword verification, SSL certificate expiry checks, webhook alerts, and SSRF protection.
3. **Frontend UI & Landing Page:** Built the responsive Dashboard, Website Details page with SVG response-time chart, Landing page, Sign In/Register flow, dark mode toggle, and SVG logo/favicon.
4. **Automated Testing & CI/CD:** Generated unit tests in `server/tests/checker.test.js` using `node:test` and a local HTTP test server, configured `oxlint` for both backend and frontend, and set up the GitHub Actions CI workflow (`.github/workflows/ci.yml`).
5. **Verification & Debugging:** Ran `oxlint`, `node --test`, and `vite build` iteratively inside Code0 to resolve lint warnings, form validation edge cases, and routing behavior.

---

## Known Limitations

- Scheduled checks stop when the server process stops.
- Checks run from a single server location, so local network issues can look like downtime.
- Uptime percentage reflects only the checks that have run.
- Some bot-protected sites (e.g., Cloudflare-gated apps) may return `403` to automated `fetch` requests.
