# PingBoard

A website uptime monitor built with the MERN stack (MongoDB, Express, React, Node.js) that checks sites automatically, tracks response times, and explains failures in plain language.

## Features

- Add, edit, and delete monitored websites
- Automatic uptime checks every 5 minutes via `node-cron`
- On-demand **Check now** button sharing the same checker service
- **Up**, **Slow** (> 2000 ms), **Down**, and **Pending** status badges
- Plain-language failure reasons for HTTP errors (401, 403, 404, 5xx) and network errors (DNS, connection refused, expired SSL, 10 s timeout)
- Per-website details page with uptime percentage and latest 50 check records
- Auto-refreshing dashboard every 30 seconds

## Technologies Used

- **Backend:** Node.js, Express, Mongoose, MongoDB, `node-cron`, `dotenv`
- **Frontend:** React, Vite, React Router (`react-router-dom`)
- **Testing:** Node.js built-in test runner (`node --test`)

## Architecture

```text
React (Vite, port 5173)
        |  REST /api (proxied in dev)
Express server (port 5000) ---- node-cron scheduler (*/5 * * * *)
        |                              |
        +------- checker service ------+---> target websites
        |
     MongoDB (websites & checks collections)
```

## Setup and Installation

1. Ensure Node.js (LTS) and MongoDB are installed and running.
2. Configure environment variables in `server/.env` (copy from `server/.env.example`):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/pingboard
   ```
3. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

## How to Run

Run the backend and frontend in two terminals:

```bash
# Terminal 1 (backend)
cd server
npm run dev
```

```bash
# Terminal 2 (frontend)
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## API List

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/websites` | List all monitored websites |
| `POST` | `/api/websites` | Add a website (`name`, `url`) |
| `GET` | `/api/websites/:id` | Get a website and its uptime percentage |
| `PUT` | `/api/websites/:id` | Update a website (changing URL clears history and resets status to Pending) |
| `DELETE` | `/api/websites/:id` | Delete a website and all its check records |
| `POST` | `/api/websites/:id/check` | Run an immediate uptime check |
| `GET` | `/api/websites/:id/checks` | Get the latest 50 checks for a website |

## Testing

Run backend unit tests:

```bash
cd server
npm test
```

## Known Limitations

- No authentication; anyone with access can add, edit, or delete monitored websites.
- No email or SMS alerts.
- Scheduled checks stop when the server process stops.
- Checks run from a single server location, so local network issues can appear as downtime.
- Uptime percentage reflects only the checks that have run.
- The server fetches any entered `http://` or `https://` URL, including internal addresses; restrict SSRF targets before public hosting.
