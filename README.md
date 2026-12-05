# Campus Task Manager

A full-stack task management application developed using React, Node.js, Express, and PostgreSQL. The application is containerized using Docker and designed for deployment using Kubernetes.

## Technologies Used

- **Frontend:** React 19, Vite
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL 18
- **Containerization:** Docker, Docker Compose
- **Frontend Web Server:** Nginx
- **Testing:** Playwright
- **Version Control:** Git and GitHub

## Project Structure

```text
campus-task-manager/
├── backend/
│   ├── src/
│   │   ├── db.js
│   │   └── server.js
│   ├── Dockerfile
│   └── package.json
├── src/
│   ├── App.jsx
│   ├── api.js
│   ├── main.jsx
│   └── style.css
├── tests/
├── .github/
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── Dockerfile.multistage
├── nginx.conf
├── package.json
├── playwright.config.js
└── vite.config.js
```

## Application Architecture

The application consists of three main components:

1. **Frontend:** React application providing the user interface.
2. **Backend:** Express API handling application requests and authentication.
3. **Database:** PostgreSQL storing application data.

Docker Compose manages the communication between the three services.

## Running Locally

### Prerequisites

- Node.js
- npm
- Docker Desktop
- Git

### Run with Docker Compose

Clone the repository:

```bash
git clone https://github.com/assilkalakesh/campus-task-manager.git
cd campus-task-manager
```

Build and start the containers:

```bash
docker compose up -d --build
```

Check running containers:

```bash
docker compose ps
```

### Application Access

| Component | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| Backend Health | http://localhost:3000/api/health |
| PostgreSQL | localhost:5433 |

### Stop the Application

```bash
docker compose down
```

Database data is stored using a Docker named volume.

## Docker Images

The application images are published to Docker Hub:

**Frontend:**
```bash
docker pull assilkalakesh/campus-task-manager:frontend
```

**Backend:**
```bash
docker pull assilkalakesh/campus-task-manager:backend
```

## Testing

Build the frontend:

```bash
npm run build
```

Run frontend tests:

```bash
npm test
```

## Version Control

The project uses Git and GitHub for source code management, including branches, commits, and Pull Requests.

GitHub Repository:

https://github.com/assilkalakesh/campus-task-manager

## Kubernetes Deployment

This project is being extended to support Kubernetes deployment using:

- Minikube
- kubectl
- Kubernetes Deployments and Services
- PersistentVolumeClaims
- ConfigMaps and Secrets
- Ingress
- K3s
- Helm Charts
- GitHub Actions CI/CD

## Author

Assil Kalakesh