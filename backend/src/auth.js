
import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { pool } from "./db.js";

const pbkdf2Async = promisify(pbkdf2);

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const MIN_PASSWORD_LENGTH = 8;

export class AuthError extends Error {}

// Hash the password using PBKDF2-SHA256.
async function hashPassword(password, salt = randomBytes(16)) {
    const hash = await pbkdf2Async(
        password,
        salt,
        100_000,
        32,
        "sha256"
    );

    return `${salt.toString("hex")}$${hash.toString("hex")}`;
}

// Check whether the entered password matches the stored hash.
async function verifyPassword(password, stored) {
    const [saltHex] = stored.split("$");

    const candidate = await hashPassword(
        password,
        Buffer.from(saltHex, "hex")
    );

    return timingSafeEqual(
        Buffer.from(candidate),
        Buffer.from(stored)
    );
}

// Validate username and password.
function validate(username, password) {
    if (!USERNAME_RE.test(username)) {
        throw new AuthError(
            "Username must be 3-20 characters: letters, digits or underscore"
        );
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new AuthError(
            `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
        );
    }

    if (!/\d/.test(password)) {
        throw new AuthError("Password must contain at least one digit");
    }
}

// Normalize username.
const normalize = (username) =>
    String(username).trim().toLowerCase();

// Register a new user.
export async function register(rawUsername, password) {
    const username = normalize(rawUsername);
    validate(username, String(password));

    try {
        await pool.query(
            "INSERT INTO users (username, password_hash) VALUES ($1, $2)",
            [
                username,
                await hashPassword(String(password))
            ]
        );
    } catch (err) {
        if (err.code === "23505") {
            throw new AuthError("Username already taken");
        }

        throw err;
    }

    return username;
}

// Login an existing user.
export async function login(rawUsername, password) {
    const username = normalize(rawUsername);

    const { rows } = await pool.query(
        "SELECT password_hash FROM users WHERE username = $1",
        [username]
    );

    if (rows.length === 0) return null;

    return (
        await verifyPassword(
            String(password),
            rows[0].password_hash
        )
    ) ? username : null;
}
