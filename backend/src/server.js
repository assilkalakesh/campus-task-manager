
import express from "express";
import { AuthError, login, register } from "./auth.js";
import { initDb, pool } from "./db.js";

const app = express();

app.use(express.json());

// Check if backend and database are working.
app.get("/api/health", async (req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
});

// Registration endpoint.
app.post("/api/register", async (req, res) => {
    const { username = "", password = "" } = req.body ?? {};

    try {
        const name = await register(username, password);

        res.status(201).json({ username: name });
    } catch (err) {
        if (err instanceof AuthError) {
            return res.status(400).json({ error: err.message });
        }

        throw err;
    }
});

// Login endpoint.
app.post("/api/login", async (req, res) => {
    const { username = "", password = "" } = req.body ?? {};

    const name = await login(username, password);

    if (!name) {
        return res.status(401).json({
            error: "Invalid username or password"
        });
    }

    res.json({ username: name });
});

// Global error handler.
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON" });
    }

    console.error(err);

    res.status(500).json({
        error: "Internal server error"
    });
});

const PORT = Number(process.env.PORT ?? 3000);

// Initialize database before accepting requests.
await initDb();

const server = app.listen(PORT, () => {
    console.log(`Backend listening on port ${PORT}`);
});

// Close connections cleanly when Docker stops the container.
process.on("SIGTERM", () => {
    server.close(() => pool.end().then(() => process.exit(0)));
});
