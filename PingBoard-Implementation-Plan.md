# PingBoard: Implementation Plan

**A website uptime monitor built with MERN that explains why a site failed.**

**Deadline:** Friday, 18 December 2026, 3:00 PM IST. **Target submission:** 1:00 PM.

---

## 1. Problem and scope

Website owners often learn their site is down only when a customer complains. PingBoard checks sites automatically, shows their status and response time, and suggests a next step when a check fails.

| Must have | Only if time remains | Not included |
|---|---|---|
| Add, edit, delete websites | Search and status filter | Login |
| Automatic check every 5 minutes | Response time chart | Email or SMS alerts |
| "Check now" button | Dark mode | Multiple check locations |
| Up, Slow, Down status | | Public deployment |
| Plain-language failure reasons | | |
| History and uptime percentage | | |

## 2. Architecture

```
React (Vite, port 5173)
        |  REST /api
Express server (port 5000) ---- node-cron scheduler
        |                              |
        +------- checker service ------+---> target websites
        |
     MongoDB
```

The "Check now" button and the scheduler use the same checker service, so the logic exists in one place.

## 3. Setup

Install Node.js (current LTS), Git, VS Code with Code0, and MongoDB (local or Atlas).

```bash
mkdir pingboard && cd pingboard
git init

mkdir server && cd server
npm init -y
npm pkg set type=module
npm install express mongoose node-cron dotenv
npm pkg set scripts.dev="node --watch server.js" scripts.start="node server.js" scripts.test="node --test"
cd ..

npm create vite@latest client -- --template react
cd client
npm install
npm install react-router-dom
```

`server/.env`

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pingboard
```

`.gitignore` (in the project root)

```
node_modules/
.env
dist/
```

Also commit `server/.env.example` with placeholder values. Never commit a real database password.

`client/vite.config.js`, so the frontend can reach the API without CORS setup:

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:5000' } },
});
```

## 4. Folder structure

```
pingboard/
  server/
    config/db.js
    models/Website.js, Check.js
    routes/websiteRoutes.js
    controllers/websiteController.js
    services/checker.js, scheduler.js
    middleware/errorHandler.js
    utils/validateUrl.js
    tests/checker.test.js
    app.js
    server.js
  client/src/
    api/websites.js
    components/SummaryBar.jsx, WebsiteCard.jsx, WebsiteForm.jsx, StatusBadge.jsx
    pages/Dashboard.jsx, WebsiteDetails.jsx
    App.jsx, main.jsx
  README.md
```

## 5. Database design

**Website**

| Field | Type | Rules |
|---|---|---|
| name | String | required, trimmed, max 60 |
| url | String | required, unique |
| lastStatus | String | Pending, Up, Slow, Down (default Pending) |
| lastStatusCode | Number | optional |
| lastResponseTime | Number | milliseconds |
| lastReason | String | optional |
| lastCheckedAt | Date | optional |
| createdAt, updatedAt | Date | `timestamps: true` |

**Check**

| Field | Type | Rules |
|---|---|---|
| websiteId | ObjectId | required, references Website |
| status | String | Up, Slow, Down |
| statusCode | Number | optional |
| responseTime | Number | milliseconds |
| reason | String | optional |
| checkedAt | Date | default now |

Add an index on `{ websiteId: 1, checkedAt: -1 }` for fast history queries.

## 6. API design

| Method | Route | Body | Success |
|---|---|---|---|
| GET | `/api/websites` | none | 200, list |
| POST | `/api/websites` | name, url | 201, new site |
| GET | `/api/websites/:id` | none | 200, site and uptime % |
| PUT | `/api/websites/:id` | name, url | 200, updated site |
| DELETE | `/api/websites/:id` | none | 204 |
| POST | `/api/websites/:id/check` | none | 200, updated site |
| GET | `/api/websites/:id/checks` | none | 200, latest 50 checks |

| Error | Status |
|---|---|
| Invalid input or id | 400 |
| Website not found | 404 |
| Duplicate URL | 409 |
| Unexpected failure | 500 |

Every error returns the same shape: `{ "message": "..." }`.

**Rules to remember**
- Deleting a website also deletes its checks.
- Changing a URL clears the old history and resets the status to Pending.
- Uptime % = (Up + Slow) / total checks x 100. With no checks, show "No data".

## 7. Core logic

`server/services/checker.js`

```js
const TIMEOUT_MS = 10_000;
const SLOW_MS = 2_000;

const HTTP_REASONS = {
  401: 'Login required. Check whether this page is public.',
  403: 'Access refused. The server may be blocking the request.',
  404: 'Page not found. Check the link.',
};

const NETWORK_REASONS = {
  ENOTFOUND: 'Domain not found. Check the spelling or DNS settings.',
  ECONNREFUSED: 'Connection refused. Check that the server is running.',
  CERT_HAS_EXPIRED: 'SSL certificate has expired. Renew it.',
};

function httpReason(code) {
  if (HTTP_REASONS[code]) return HTTP_REASONS[code];
  if (code >= 500) return 'Server error. Check the application logs.';
  return `Request failed with status ${code}.`;
}

export async function checkUrl(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const responseTime = Date.now() - start;
    await res.body?.cancel();

    if (res.status >= 400) {
      return { status: 'Down', statusCode: res.status, responseTime, reason: httpReason(res.status) };
    }
    const status = responseTime > SLOW_MS ? 'Slow' : 'Up';
    return { status, statusCode: res.status, responseTime, reason: null };
  } catch (err) {
    const reason =
      err.name === 'TimeoutError'
        ? 'No response within 10 seconds.'
        : NETWORK_REASONS[err.cause?.code] ?? 'Could not reach the website.';
    return { status: 'Down', statusCode: null, responseTime: Date.now() - start, reason };
  }
}
```

**Saving a result** (`runCheck(website)`): call `checkUrl`, create a `Check` record, then copy the result into the website's `last...` fields.

**Scheduler** (`services/scheduler.js`):
- Run `cron.schedule('*/5 * * * *', ...)`.
- Load all websites and check them with `Promise.allSettled`, so one failure does not stop the others.
- Keep an `isRunning` flag so a new run cannot overlap the previous one.

## 8. Frontend plan

| Screen | Route | Contents |
|---|---|---|
| Dashboard | `/` | Summary counts, add form, website cards |
| Details | `/websites/:id` | Uptime %, latest reason, history table |

- Each card shows name, URL, status badge, response time, last checked, and Check now, Edit and Delete buttons.
- Show loading, empty and error states.
- Disable buttons while a request is running.
- Confirm before deleting.
- Reload the dashboard data every 30 seconds, and clear the timer when the page closes.
- Use green for Up, amber for Slow, red for Down, grey for Pending, with the status written as text too.

## 9. Validation and error handling

- Validate on both the frontend and the backend.
- Parse URLs with `new URL()` and allow only `http:` and `https:`.
- Reject empty names and invalid MongoDB ids.
- Turn MongoDB error code `11000` into a 409 response.
- Handle all errors in one `errorHandler` middleware.
- Stop the server with a clear message if the database connection fails.

## 10. Timeline

| When | Work | Commit message |
|---|---|---|
| Thu 4:30 to 5:30 PM | Setup, database connection, models | `chore: project setup and models` |
| Thu 5:30 to 7:30 PM | CRUD APIs, validation, error handling | `feat: website CRUD API` |
| Thu 7:30 to 9:00 PM | Checker, scheduler, check and history APIs | `feat: uptime checks and scheduler` |
| Thu 9:30 PM to 12:30 AM | Dashboard, form, cards, details page | `feat: dashboard and details UI` |
| Sleep | | |
| Fri 7:00 to 9:00 AM | Testing and bug fixes | `test: checker tests and fixes` |
| Fri 9:00 to 11:00 AM | README, screenshots, demo video | `docs: add README and screenshots` |
| Fri 11:00 AM to 1:00 PM | Clean clone test, review code, submit | |

If you fall behind, drop the optional features first. Do not drop testing or the README.

## 11. Testing

**Automated** (`server/tests/checker.test.js`, run with `npm test`): start a small local server inside the test and confirm that 200 gives Up, 404 and 500 give Down, and a delayed reply gives Slow.

**Manual**

| Test | Expected result |
|---|---|
| Add `https://example.com` and check | Up |
| Add a domain that does not exist, such as `https://nothing.invalid` | Down, domain reason |
| Add `http://localhost:9999` with nothing running | Down, connection refused |
| Submit an empty name or `abc` as URL | Validation message |
| Add the same URL twice | Duplicate message |
| Edit a URL | History cleared |
| Delete a website | Site and checks removed |
| Stop MongoDB and use the app | Clear error, no crash |
| Wait 5 minutes | New history entry appears |

Record the actual results. Only report tests you really ran.

## 12. Code0 activity log

Complete this while you work.

| # | Task | What you asked | What Code0 produced | What you verified | Outcome |
|---|---|---|---|---|---|
| 1 | Database models | | | | |
| 2 | CRUD APIs | | | | |
| 3 | Dashboard components | | | | |
| 4 | Debugging checks | | | | |
| 5 | Writing tests | | | | |

## 13. README outline

1. Project name and description
2. Features
3. Technologies used
4. Architecture
5. Setup and installation
6. How to run
7. API list
8. Screenshots or demo link
9. Testing done
10. AI development experience with Code0 (3 to 5 tasks)
11. Known limitations

**To run:** `npm run dev` inside `server`, and `npm run dev` inside `client` in a second terminal.

## 14. Known limitations

- No login, so anyone with access can change the data.
- No alerts.
- Checks stop when the server stops.
- Checks run from one location, so local network problems can look like downtime.
- Uptime % reflects only the checks that ran.
- The server requests any URL entered, including internal addresses. This must be restricted before public hosting.

## 15. Be ready to explain

- How a request travels from React to MongoDB and back
- Why websites and checks are separate collections
- How the scheduler and timeout work
- Why `Promise.allSettled` is used
- How uptime % is calculated
- What you would improve next

## 16. Submission checklist

- [ ] Public GitHub repository
- [ ] No `.env` or passwords committed
- [ ] Fresh clone installs and runs
- [ ] README complete with screenshots
- [ ] 3 to 5 Code0 activities documented
- [ ] Repository link emailed to career@frigga.cloud
