// Ledger backend — Express + SQLite
// Provides a REST API for the to-do dashboard (tasks: create, read, update, delete).

const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

// --- CORS ---
// Allow requests from any origin so the frontend (e.g. GitHub Pages) can call this API.
// If you want to lock it down later, replace origin: "*" with your frontend's URL.
app.use(cors({ origin: "*" }));
app.use(express.json());

// --- Database setup ---
const DB_PATH = path.join(__dirname, "ledger.db");
const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT '',
    priority TEXT DEFAULT 'medium',
    due TEXT,
    done INTEGER DEFAULT 0,
    createdAt INTEGER NOT NULL,
    completedAt INTEGER
  );
`);

function rowToTask(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category || "",
    priority: row.priority || "medium",
    due: row.due || null,
    done: !!row.done,
    createdAt: row.createdAt,
    completedAt: row.completedAt || null,
  };
}

// --- Routes ---

// Health check (useful once deployed, to confirm the service is alive)
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "ledger-backend" });
});

// GET /api/tasks — list all tasks
app.get("/api/tasks", (req, res) => {
  const rows = db.prepare("SELECT * FROM tasks ORDER BY createdAt ASC").all();
  res.json(rows.map(rowToTask));
});

// POST /api/tasks — create a task
app.post("/api/tasks", (req, res) => {
  const { title, category, priority, due } = req.body || {};
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "title is required" });
  }
  const task = {
    id: crypto.randomUUID(),
    title: title.trim(),
    category: (category || "").trim(),
    priority: ["low", "medium", "high"].includes(priority) ? priority : "medium",
    due: due || null,
    done: 0,
    createdAt: Date.now(),
    completedAt: null,
  };
  db.prepare(
    `INSERT INTO tasks (id, title, category, priority, due, done, createdAt, completedAt)
     VALUES (@id, @title, @category, @priority, @due, @done, @createdAt, @completedAt)`
  ).run(task);
  res.status(201).json(rowToTask(task));
});

// PATCH /api/tasks/:id — update a task (e.g. toggle done, edit fields)
app.patch("/api/tasks/:id", (req, res) => {
  const existing = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "task not found" });

  const updates = req.body || {};
  const next = {
    title: updates.title !== undefined ? String(updates.title).trim() : existing.title,
    category: updates.category !== undefined ? String(updates.category).trim() : existing.category,
    priority:
      updates.priority !== undefined && ["low", "medium", "high"].includes(updates.priority)
        ? updates.priority
        : existing.priority,
    due: updates.due !== undefined ? updates.due : existing.due,
    done: updates.done !== undefined ? (updates.done ? 1 : 0) : existing.done,
  };
  next.completedAt = next.done ? (existing.completedAt || Date.now()) : null;

  db.prepare(
    `UPDATE tasks SET title=@title, category=@category, priority=@priority, due=@due, done=@done, completedAt=@completedAt WHERE id=@id`
  ).run({ ...next, id: req.params.id });

  const updated = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id);
  res.json(rowToTask(updated));
});

// DELETE /api/tasks/:id — delete a single task
app.delete("/api/tasks/:id", (req, res) => {
  const result = db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "task not found" });
  res.status(204).send();
});

// POST /api/tasks/clear-done — delete all completed tasks
app.post("/api/tasks/clear-done", (req, res) => {
  const result = db.prepare("DELETE FROM tasks WHERE done = 1").run();
  res.json({ deleted: result.changes });
});

// POST /api/tasks/import — bulk import tasks (used by the Import button)
app.post("/api/tasks/import", (req, res) => {
  const items = Array.isArray(req.body) ? req.body : [];
  const insert = db.prepare(
    `INSERT INTO tasks (id, title, category, priority, due, done, createdAt, completedAt)
     VALUES (@id, @title, @category, @priority, @due, @done, @createdAt, @completedAt)`
  );
  const insertMany = db.transaction((tasks) => {
    let count = 0;
    for (const t of tasks) {
      if (!t || typeof t.title !== "string" || !t.title.trim()) continue;
      insert.run({
        id: t.id || crypto.randomUUID(),
        title: t.title.trim(),
        category: t.category || "",
        priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
        due: t.due || null,
        done: t.done ? 1 : 0,
        createdAt: t.createdAt || Date.now(),
        completedAt: t.completedAt || null,
      });
      count++;
    }
    return count;
  });
  const imported = insertMany(items);
  res.json({ imported });
});

app.listen(PORT, () => {
  console.log(`Ledger backend listening on port ${PORT}`);
});
