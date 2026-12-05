
import React, { useState } from "react";
import {
  login,
  register,
  logout as apiLogout,
  getCourses,
  getTasks,
  addCourse as apiAddCourse,
  deleteCourse as apiDeleteCourse,
  addTask as apiAddTask,
  updateTask,
  deleteTask as apiDeleteTask
} from "./api.js";

function App() {
  const [page, setPage] = useState("Login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [currentUser, setCurrentUser] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskCourse, setTaskCourse] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");

  // Load courses and tasks from PostgreSQL.
  async function loadData() {
    const [courseData, taskData] = await Promise.all([
      getCourses(),
      getTasks()
    ]);

    setCourses(courseData);

    setTasks(taskData.map(task => ({
      ...task,
      done: task.completed,
      course: task.course || "No course"
    })));

    setTaskCourse(String(courseData[0]?.id ?? ""));
  }

  // Login or register.
  async function handleAuth(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      let name;

      if (page === "Register") {
        name = await register(username, password);
      } else {
        name = await login(username, password);

        if (!name) {
          setError("Invalid username or password.");
          return;
        }
      }

      await loadData();

      setCurrentUser(name);
      setPage("Dashboard");
      setPassword("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Logout.
  function logout() {
    apiLogout();
    setCurrentUser("");
    setUsername("");
    setPassword("");
    setTasks([]);
    setCourses([]);
    setTaskCourse("");
    setPage("Login");
    setError("");
  }

  // Add a course to PostgreSQL.
  async function addCourse(e) {
    e.preventDefault();
    setError("");

    if (!courseName.trim() || !courseCode.trim()) return;

    try {
      const newCourse = await apiAddCourse(
        courseName,
        courseCode
      );

      setCourses([...courses, newCourse]);

      if (!taskCourse) {
        setTaskCourse(String(newCourse.id));
      }

      setCourseName("");
      setCourseCode("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Delete a course.
  async function deleteCourse(id) {
    setError("");

    const hasTasks = tasks.some(
      task => Number(task.course_id) === Number(id)
    );

    if (hasTasks) {
      alert("This course has tasks. Delete those tasks first.");
      return;
    }

    try {
      await apiDeleteCourse(id);
      setCourses(courses.filter(course => course.id !== id));

      if (String(id) === taskCourse) {
        const remaining = courses.filter(course => course.id !== id);
        setTaskCourse(String(remaining[0]?.id ?? ""));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  // Add a task to PostgreSQL.
  async function addTask(e) {
    e.preventDefault();
    setError("");

    if (!taskTitle.trim() || !taskCourse) return;

    try {
      await apiAddTask(taskTitle, Number(taskCourse));

      const updatedTasks = await getTasks();

      setTasks(updatedTasks.map(task => ({
        ...task,
        done: task.completed,
        course: task.course || "No course"
      })));

      setTaskTitle("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Change task completion status in PostgreSQL.
  async function toggleTask(id) {
    setError("");

    const task = tasks.find(item => item.id === id);
    if (!task) return;

    try {
      const updated = await updateTask(id, !task.done);

      setTasks(tasks.map(item =>
        item.id === id
          ? { ...item, completed: updated.completed, done: updated.completed }
          : item
      ));
    } catch (err) {
      setError(err.message);
    }
  }

  // Delete a task from PostgreSQL.
  async function deleteTask(id) {
    setError("");

    try {
      await apiDeleteTask(id);
      setTasks(tasks.filter(task => task.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const completed = tasks.filter(task => task.done).length;
  const pending = tasks.length - completed;

  // LOGIN AND REGISTER PAGES
  if (!currentUser) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h1>Campus Manager</h1>

          <p className="muted">
            {page === "Login"
              ? "Welcome back! Sign in to continue."
              : "Create your student account."}
          </p>

          <h2>{page}</h2>

          {error && <p className="error">{error}</p>}

          <form className="auth-form" onSubmit={handleAuth}>
            <label>Username</label>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <button className="primary" type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : page === "Login" ? "Login" : "Create Account"}
            </button>
          </form>

          <p className="auth-switch">
            {page === "Login"
              ? "Don't have an account? "
              : "Already have an account? "}

            <button
              className="link-button"
              onClick={() => {
                setPage(page === "Login" ? "Register" : "Login");
                setError("");
              }}
            >
              {page === "Login" ? "Register" : "Login"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // MAIN APPLICATION
  return (
    <div className="app">
      <aside className="sidebar">
        <h2>Campus Manager</h2>

        {["Dashboard", "Tasks", "Courses"].map(item => (
          <button
            key={item}
            className={`nav-button ${page === item ? "active" : ""}`}
            onClick={() => {
              setPage(item);
              setError("");
            }}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="content">
        <header className="header">
          <div>
            <h1>{page}</h1>
            <span className="muted">Welcome, {currentUser}!</span>
          </div>

          <button className="danger" onClick={logout}>
            Logout
          </button>
        </header>

        {error && <p className="error">{error}</p>}

        {page === "Dashboard" && (
          <>
            <div className="grid">
              <div className="card">
                <p className="muted">Total Tasks</p>
                <div className="stat">{tasks.length}</div>
              </div>

              <div className="card">
                <p className="muted">Completed Tasks</p>
                <div className="stat">{completed}</div>
              </div>

              <div className="card">
                <p className="muted">Pending Tasks</p>
                <div className="stat">{pending}</div>
              </div>

              <div className="card">
                <p className="muted">My Courses</p>
                <div className="stat">{courses.length}</div>
              </div>
            </div>

            <div className="card" style={{ marginTop: 25 }}>
              <h2>Recent Tasks</h2>

              {tasks.slice(0, 5).map(task => (
                <div className="task" key={task.id}>
                  <span className={task.done ? "completed" : ""}>
                    {task.title}
                  </span>
                  <span className="muted">{task.course}</span>
                </div>
              ))}

              {tasks.length === 0 && <p>No tasks yet.</p>}
            </div>
          </>
        )}

        {page === "Tasks" && (
          <div className="card">
            <h2>Manage Your Tasks</h2>

            <form className="form" onSubmit={addTask}>
              <input
                placeholder="Enter task title"
                value={taskTitle}
                onChange={e => setTaskTitle(e.target.value)}
                required
              />

              <select
                value={taskCourse}
                onChange={e => setTaskCourse(e.target.value)}
                required
              >
                {courses.map(course => (
                  <option key={course.id} value={String(course.id)}>
                    {course.name}
                  </option>
                ))}
              </select>

              <button
                className="primary"
                type="submit"
                disabled={courses.length === 0}
              >
                Add Task
              </button>
            </form>

            {courses.length === 0 && (
              <p>Add a course before creating tasks.</p>
            )}

            {tasks.map(task => (
              <div className="task" key={task.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                  />

                  <span className={task.done ? "completed" : ""}>
                    {task.title}
                  </span>

                  <small className="muted"> — {task.course}</small>
                </label>

                <button
                  className="danger"
                  onClick={() => deleteTask(task.id)}
                >
                  Delete
                </button>
              </div>
            ))}

            {tasks.length === 0 && (
              <p>No tasks available. Add your first task!</p>
            )}
          </div>
        )}

        {page === "Courses" && (
          <div className="card">
            <h2>My Courses</h2>

            <form className="form" onSubmit={addCourse}>
              <input
                placeholder="Course name"
                value={courseName}
                onChange={e => setCourseName(e.target.value)}
                required
              />

              <input
                placeholder="Course code"
                value={courseCode}
                onChange={e => setCourseCode(e.target.value)}
                required
              />

              <button className="primary" type="submit">
                Add Course
              </button>
            </form>

            {courses.map(course => (
              <div className="course" key={course.id}>
                <div>
                  <strong>{course.name}</strong>
                  <p className="muted">{course.code}</p>
                </div>

                <button
                  className="danger"
                  onClick={() => deleteCourse(course.id)}
                >
                  Delete
                </button>
              </div>
            ))}

            {courses.length === 0 && <p>No courses available.</p>}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
