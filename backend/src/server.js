
import express from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { AuthError, login, register } from "./auth.js";
import { initDb, pool } from "./db.js";

const app = express();
app.use(express.json());

const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
}

// Create authentication token (12-hour expiry).
function createToken(username) {
    const payload = Buffer.from(JSON.stringify({
        username,
        exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60
    })).toString("base64url");

    const signature = createHmac("sha256", SESSION_SECRET)
        .update(payload)
        .digest("base64url");

    return `${payload}.${signature}`;
}

// Verify authentication token.
function verifyToken(token) {
    try {
        const [payload, signature, extra] = token.split(".");
        if (!payload || !signature || extra !== undefined) return null;

        const expected = createHmac("sha256", SESSION_SECRET)
            .update(payload)
            .digest();

        const received = Buffer.from(signature, "base64url");

        if (
            received.length !== expected.length ||
            !timingSafeEqual(received, expected)
        ) return null;

        const data = JSON.parse(
            Buffer.from(payload, "base64url").toString()
        );

        if (!data.username || data.exp <= Date.now() / 1000) return null;

        return data.username;
    } catch {
        return null;
    }
}

// Middleware protecting private endpoints.
function requireAuth(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
    }

    const username = verifyToken(header.slice(7));

    if (!username) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.username = username;
    next();
}

// HEALTH CHECK
app.get("/api/health", async (req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
});

// REGISTER
app.post("/api/register", async (req, res) => {
    const { username = "", password = "" } = req.body ?? {};

    try {
        const name = await register(username, password);

        res.status(201).json({
            username: name,
            token: createToken(name)
        });
    } catch (err) {
        if (err instanceof AuthError) {
            return res.status(400).json({ error: err.message });
        }
        throw err;
    }
});

// LOGIN
app.post("/api/login", async (req, res) => {
    const { username = "", password = "" } = req.body ?? {};
    const name = await login(username, password);

    if (!name) {
        return res.status(401).json({
            error: "Invalid username or password"
        });
    }

    res.json({
        username: name,
        token: createToken(name)
    });
});

// CURRENT USER
app.get("/api/me", requireAuth, (req, res) => {
    res.json({ username: req.username });
});

// GET COURSES
app.get("/api/courses", requireAuth, async (req, res) => {
    const { rows } = await pool.query(
        "SELECT * FROM courses WHERE username = $1 ORDER BY id",
        [req.username]
    );
    res.json(rows);
});

// ADD COURSE
app.post("/api/courses", requireAuth, async (req, res) => {
    const { name = "", code = "" } = req.body ?? {};

    if (
        typeof name !== "string" ||
        typeof code !== "string" ||
        !name.trim() ||
        !code.trim()
    ) {
        return res.status(400).json({
            error: "Course name and code are required"
        });
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO courses (username, name, code)
             VALUES ($1, $2, $3) RETURNING *`,
            [req.username, name.trim(), code.trim()]
        );

        res.status(201).json(rows[0]);
    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({ error: "Course already exists" });
        }
        throw err;
    }
});

// DELETE COURSE
app.delete("/api/courses/:id", requireAuth, async (req, res) => {
    const result = await pool.query(
        "DELETE FROM courses WHERE id = $1 AND username = $2",
        [req.params.id, req.username]
    );

    if (!result.rowCount) {
        return res.status(404).json({ error: "Course not found" });
    }

    res.json({ message: "Course deleted" });
});

// GET TASKS
app.get("/api/tasks", requireAuth, async (req, res) => {
    const { rows } = await pool.query(
        `SELECT t.*, c.name AS course
         FROM tasks t
         LEFT JOIN courses c ON t.course_id = c.id
         WHERE t.username = $1
         ORDER BY t.id DESC`,
        [req.username]
    );

    res.json(rows);
});

// ADD TASK
app.post("/api/tasks", requireAuth, async (req, res) => {
    const { title = "", courseId } = req.body ?? {};

    if (typeof title !== "string" || !title.trim() || !courseId) {
        return res.status(400).json({
            error: "Task title and course are required"
        });
    }

    const course = await pool.query(
        "SELECT id FROM courses WHERE id = $1 AND username = $2",
        [courseId, req.username]
    );

    if (!course.rowCount) {
        return res.status(400).json({ error: "Invalid course" });
    }

    const { rows } = await pool.query(
        `INSERT INTO tasks (username, course_id, title)
         VALUES ($1, $2, $3) RETURNING *`,
        [req.username, courseId, title.trim()]
    );

    res.status(201).json(rows[0]);
});

// UPDATE TASK
app.patch("/api/tasks/:id", requireAuth, async (req, res) => {
    const { completed } = req.body ?? {};

    if (typeof completed !== "boolean") {
        return res.status(400).json({
            error: "Completed must be true or false"
        });
    }

    const { rows } = await pool.query(
        `UPDATE tasks SET completed = $1
         WHERE id = $2 AND username = $3
         RETURNING *`,
        [completed, req.params.id, req.username]
    );

    if (!rows.length) {
        return res.status(404).json({ error: "Task not found" });
    }

    res.json(rows[0]);
});

// DELETE TASK
app.delete("/api/tasks/:id", requireAuth, async (req, res) => {
    const result = await pool.query(
        "DELETE FROM tasks WHERE id = $1 AND username = $2",
        [req.params.id, req.username]
    );

    if (!result.rowCount) {
        return res.status(404).json({ error: "Task not found" });
    }

    res.json({ message: "Task deleted" });
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON" });
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error" });
});

// START SERVER
const PORT = Number(process.env.PORT ?? 3000);

await initDb();

const server = app.listen(PORT, () => {
    console.log(`Backend listening on port ${PORT}`);
});

process.on("SIGTERM", () => {
    server.close(() => pool.end().then(() => process.exit(0)));
});
