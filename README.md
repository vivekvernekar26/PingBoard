# PingBoard

**A website uptime monitor built with the MERN stack that explains why a site failed.**

Website owners often learn their site is down only when a customer complains. PingBoard checks monitored websites automatically every 5 minutes, tracks response times and uptime percentages, and translates HTTP and network errors into plain-language next steps.

---

## Features

- **Website management:** Add, edit, and delete monitored websites with frontend and backend validation (`http://` and `https://` only, max 60-character name, duplicate URL protection).
- **Automatic scheduled checks:** Background `node-cron` job checks all websites every 5 minutes (`*/5 * * * *`) using `Promise.allSettled` and an overlap lock (`isRunning`).
- **On-demand checks:** **Check now** button on every card and details page, powered by the exact same checker service as the scheduler.
- **Status classification:**
  - **Up** (green): HTTP status `< 400` and response time `<= 2000 ms`
  - **Slow** (amber): HTTP status `< 400` and response time `> 2000 ms`
  - **Down** (red): HTTP status `>= 400`, network failure, or `10 s` timeout
  - **Pending** (grey): Newly added or URL-updated website awaiting its first check
- **Plain-language failure reasons:**
  - `401` -> *"Login required. Check whether this page is public."*
  - `403` -> *"Access refused. The server may be blocking the request."*
  - `404` -> *"Page not found. Check the link."*
  - `5xx` -> *"Server error. Check the application logs."*
  - `ENOTFOUND` -> *"Domain not found. Check the spelling or DNS settings."*
  - `ECONNREFUSED` -> *"Connection refused. Check that the server is running."*
  - `CERT_HAS_EXPIRED` -> *"SSL certificate has expired. Renew it."*
  - `TimeoutError` (> 10 s) -> *"No response within 10 seconds."*
- **History & uptime percentage:** Per-website details page (`/websites/:id`) showing uptime percentage (`(Up + Slow) / totalChecks * 100`, or `"No data"` when empty) and the latest 50 check records.
- **Live dashboard polling:** Dashboard refreshes every 30 seconds and cleans up its interval on unmount.

---

## Technologies Used

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router (`react-router-dom` 7) |
| Backend | Node.js 22 (ES Modules), Express 5, `node-cron`, `dotenv` |
| Database | MongoDB, Mongoose 9 |
| Linting | `oxlint` (both `client` and `server`) |
| Testing | Node.js built-in test runner (`node --test`) |
| CI/CD | GitHub Actions |

---

## Architecture & Workflows

### System Architecture

```text
React (Vite, port 5173)
        │  REST /api (proxied to port 5000 in dev)
        ▼
Express server (port 5000) ──── node-cron scheduler (*/5 * * * *)
        │                                │
        └──────── checker service ───────┴──▶ target websites (fetch, 10 s timeout)
        │
        ▼
     MongoDB
  ├── websites (current status, response time, last reason)
  └── checks   (historical records, indexed on { websiteId: 1, checkedAt: -1 })
```

### Uptime Check Workflow (On-Demand & Scheduled)

1. Triggered either by `POST /api/websites/:id/check` (**Check now**) or every 5 minutes by `scheduler.js` (`runScheduledChecks`).
2. The scheduler checks `isRunning` so overlapping cron runs are skipped, loads all `Website` documents, and runs checks concurrently via `Promise.allSettled` so one failing site never blocks others.
3. `checkUrl(url)` in `server/services/checker.js` sends a `fetch` request with `AbortSignal.timeout(10_000)` and measures elapsed milliseconds.
4. Status is classified as `Up`, `Slow` (> 2000 ms), or `Down` (HTTP >= 400 or network/timeout error with a plain-language reason).
5. `runCheck(website)` inserts a new `Check` document and updates the `Website` document's `lastStatus`, `lastStatusCode`, `lastResponseTime`, `lastReason`, and `lastCheckedAt` fields.

### Data Lifecycle Rules

- **Updating a URL (`PUT /api/websites/:id`):** If the URL changes, all previous `Check` documents for that site are deleted and the website status resets to `Pending`.
- **Deleting a website (`DELETE /api/websites/:id`):** Deletes both the `Website` document and all associated `Check` documents.
- **Duplicate URLs:** MongoDB unique index error (`11000`) is mapped to HTTP `409 Conflict` with `{ "message": "This URL is already being monitored." }`.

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
│   ├── controllers/websiteController.js
│   ├── middleware/errorHandler.js
│   ├── models/
│   │   ├── Check.js
│   │   └── Website.js
│   ├── routes/websiteRoutes.js
│   ├── services/
│   │   ├── checker.js
│   │   └── scheduler.js
│   ├── tests/checker.test.js
│   ├── utils/validateUrl.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── client/
│   ├── src/
│   │   ├── api/websites.js
│   │   ├── components/
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── SummaryBar.jsx
│   │   │   ├── WebsiteCard.jsx
│   │   │   └── WebsiteForm.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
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
- **MongoDB** running locally or a MongoDB Atlas connection string

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and update values if needed:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pingboard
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

Open `http://localhost:5173` in your browser. If MongoDB is unreachable, the server logs a clear error and exits without crashing silently.

---

## API Reference

All error responses return `{ "message": "..." }` with status `400` (invalid input/ID), `404` (not found), `409` (duplicate URL), or `500` (unexpected server error).

| Method | Route | Request Body | Success Response |
|---|---|---|---|
| `GET` | `/api/health` | — | `200` `{ "status": "ok" }` |
| `GET` | `/api/websites` | — | `200` Array of websites |
| `POST` | `/api/websites` | `{ "name", "url" }` | `201` Created website |
| `GET` | `/api/websites/:id` | — | `200` Website with `uptimePercentage` and `totalChecks` |
| `PUT` | `/api/websites/:id` | `{ "name", "url" }` | `200` Updated website |
| `DELETE` | `/api/websites/:id` | — | `204` No content |
| `POST` | `/api/websites/:id/check` | — | `200` Updated website after check |
| `GET` | `/api/websites/:id/checks` | — | `200` Latest 50 checks (newest first) |

---

## Testing & Verification

### Automated Checks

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
- `server`: `oxlint` passed (0 warnings, 0 errors across 12 files); `node --test` passed 7/7 tests in `server/tests/checker.test.js` (local HTTP server testing 200 Up, 404 Down, 500 Down, >2000 ms Slow, closed-port connection refused, and URL/name validation).
- `client`: `oxlint` passed (0 warnings, 0 errors across 10 files); `vite build` succeeded.

---

## Known Limitations

- No authentication; anyone with access can add, edit, or delete monitored websites.
- No email or SMS alerts.
- Scheduled checks stop when the server process stops.
- Checks run from a single server location, so local network issues can look like downtime.
- Uptime percentage reflects only the checks that have run.
- The server fetches any entered `http://` or `https://` URL, including internal addresses; restrict SSRF targets before public hosting.
