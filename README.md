# Ledger Backend

A small REST API (Node.js + Express + SQLite) that stores the Ledger to-do
dashboard's tasks in a real database instead of the browser's `localStorage`.

## Endpoints

| Method | Path                     | Description                          |
|--------|--------------------------|---------------------------------------|
| GET    | `/`                      | Health check                          |
| GET    | `/api/tasks`             | List all tasks                        |
| POST   | `/api/tasks`             | Create a task                         |
| PATCH  | `/api/tasks/:id`         | Update a task (e.g. `{ "done": true }`)|
| DELETE | `/api/tasks/:id`         | Delete a task                         |
| POST   | `/api/tasks/clear-done`  | Delete all completed tasks            |
| POST   | `/api/tasks/import`      | Bulk-import an array of tasks         |

## Run it locally

```bash
npm install
npm start
```

The API will be at `http://localhost:3000`. Try it:

```bash
curl http://localhost:3000/
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy milk","category":"Errands","priority":"low"}'
curl http://localhost:3000/api/tasks
```

## Deploy it for free (Render)

This is the easiest free option — no credit card, deploys straight from GitHub.

1. **Put this backend folder in its own GitHub repo** (or a subfolder of one).
   ```bash
   cd ledger-backend
   git init
   git add .
   git commit -m "Ledger backend"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. Go to **[render.com](https://render.com)** and sign up / log in (you can use your GitHub account).
3. Click **New +** → **Web Service**.
4. Connect your GitHub account and select the repo you just pushed.
5. Fill in:
   - **Name**: `ledger-backend` (or anything)
   - **Root Directory**: leave blank if the repo *only* contains this backend, otherwise set it to the subfolder path (e.g. `ledger-backend`)
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
6. Click **Create Web Service**. Wait 1–2 minutes for the first deploy.
7. Once it's live, Render gives you a public URL like:
   `https://ledger-backend-xxxx.onrender.com`
   **That URL is your backend link** — that's what you submit.
8. Test it: visit `https://ledger-backend-xxxx.onrender.com/` in a browser — you should see `{"status":"ok","service":"ledger-backend"}`.

### A couple of things worth knowing (good to mention if asked)
- **Free tier sleeps when idle.** The first request after inactivity can take ~30–60 seconds while it wakes up — that's normal, not a bug.
- **The SQLite file resets on redeploy.** Render's free tier doesn't keep a persistent disk, so if you push a new commit or the service restarts, stored tasks are cleared. This is fine for a class demo; for something that needs to keep data long-term permanently, the fix is adding a Render persistent disk (paid) or switching to a hosted database like Render's free PostgreSQL / MongoDB Atlas free tier.

## Connect the frontend

In `index.html`, near the top of the `<script>` block, there's this line:

```js
var API_BASE = window.LEDGER_API_BASE || "http://localhost:3000";
```

Once deployed, replace `"http://localhost:3000"` with your real Render URL, e.g.:

```js
var API_BASE = window.LEDGER_API_BASE || "https://ledger-backend-xxxx.onrender.com";
```

Then redeploy/re-upload `index.html` (e.g. push it to GitHub Pages) so the live dashboard talks to the live backend.
