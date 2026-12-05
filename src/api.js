
export class ApiError extends Error {}

// Keep the token in memory rather than persistent browser storage.
let authToken = null;

async function request(path, options = {}) {
    let res;

    const headers = {};

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }

    try {
        res = await fetch(`/api${path}`, {
            ...options,
            headers,
            body: options.body === undefined
                ? undefined
                : JSON.stringify(options.body)
        });
    } catch {
        throw new ApiError("Server unavailable, please try again");
    }

    if (res.status >= 500) {
        throw new ApiError("Server unavailable, please try again");
    }

    const data = await res.json().catch(() => ({}));

    return { ok: res.ok, status: res.status, data };
}

// Register a new user.
export async function register(username, password) {
    const res = await request("/register", {
        method: "POST",
        body: { username, password }
    });

    if (!res.ok) {
        throw new ApiError(res.data.error ?? "Registration failed");
    }

    authToken = res.data.token;
    return res.data.username;
}

// Login an existing user.
export async function login(username, password) {
    const res = await request("/login", {
        method: "POST",
        body: { username, password }
    });

    if (res.ok) {
        authToken = res.data.token;
        return res.data.username;
    }

    if (res.status === 401) return null;

    throw new ApiError(res.data.error ?? "Login failed");
}

// Clear the current authentication token.
export function logout() {
    authToken = null;
}

// Check the current authenticated user.
export async function getMe() {
    const res = await request("/me");

    if (!res.ok) {
        throw new ApiError(res.data.error ?? "Authentication failed");
    }

    return res.data.username;
}

// Courses API.
export async function getCourses() {
    const res = await request("/courses");
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not load courses");
    return res.data;
}

export async function addCourse(name, code) {
    const res = await request("/courses", {
        method: "POST",
        body: { name, code }
    });
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not add course");
    return res.data;
}

export async function deleteCourse(id) {
    const res = await request(`/courses/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not delete course");
}

// Tasks API.
export async function getTasks() {
    const res = await request("/tasks");
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not load tasks");
    return res.data;
}

export async function addTask(title, courseId) {
    const res = await request("/tasks", {
        method: "POST",
        body: { title, courseId }
    });
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not add task");
    return res.data;
}

export async function updateTask(id, completed) {
    const res = await request(`/tasks/${id}`, {
        method: "PATCH",
        body: { completed }
    });
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not update task");
    return res.data;
}

export async function deleteTask(id) {
    const res = await request(`/tasks/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new ApiError(res.data.error ?? "Could not delete task");
}
