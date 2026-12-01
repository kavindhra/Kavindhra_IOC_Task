# OpsPulse — IT Incident Command Center

A full-stack IT service management and incident-tracking starter project.

## Stack
- Frontend: React + Vite + Axios
- Backend: Java 25, Spring Boot 3.5.16, Spring Web, Spring Data JPA, Spring Security
- Security: BCrypt password hashing, JWT bearer authentication, role-based endpoint protection
- Database: MySQL 8
- DevOps: Dockerfiles, Docker Compose, GitHub Actions CI workflow, Spring Boot Actuator

## Features
- Register and login
- BCrypt password hashing and JWT authentication
- Roles: `ADMIN`, `ENGINEER`, `EMPLOYEE`
- Create, list, view, update and delete incidents
- Assign incidents and update their status (admin/engineer)
- Responsive dark "command center" dashboard
- Search and filter incidents
- Docker Compose setup for frontend, backend and MySQL
- GitHub Actions backend build and frontend build

## Run locally (without Docker)

### 1. Requirements
- Java 25+
- Maven 3.9+
- Node.js 20+
- MySQL 8+

### 2. Database
Create a database:
```sql
CREATE DATABASE opspulse;
```
Update `backend/src/main/resources/application.properties` if your MySQL username/password differs.

### 3. Backend
```bash
cd backend
mvn spring-boot:run
```
Backend: http://localhost:8080

### 4. Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

## Run with Docker
From the project root:
```bash
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080
- MySQL: localhost:3307 (container port 3306)

Stop:
```bash
docker compose down
```
Remove database volume too:
```bash
docker compose down -v
```

## First admin account
Register normally, then promote a user to ADMIN directly in MySQL for local demonstration:
```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```
Log out and log in again to receive a JWT with the updated role.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create employee account |
| POST | `/api/auth/login` | Public | Get JWT |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/incidents` | Authenticated | List incidents (employee sees own; admin/engineer see all) |
| GET | `/api/incidents/{id}` | Authenticated | Incident detail |
| POST | `/api/incidents` | Authenticated | Create incident |
| PUT | `/api/incidents/{id}` | Owner/admin/engineer | Update incident |
| DELETE | `/api/incidents/{id}` | Admin/owner | Delete incident |
| PUT | `/api/incidents/{id}/assign/{userId}` | Admin | Assign engineer |
| PUT | `/api/incidents/{id}/status` | Admin/engineer | Update status |
| GET | `/api/users/engineers` | Admin/engineer | List engineers |

All protected endpoints require:
`Authorization: Bearer <JWT>`

## Security notes
- Passwords are stored using BCrypt hashes, never plain text.
- JWT secret is supplied through `JWT_SECRET`; replace the development secret before deployment.
- CORS is restricted to the configured frontend origin.
- This is an educational portfolio starter, not a production-certified service. Before production, add refresh-token rotation, email verification, rate limiting, audit retention, secret management, HTTPS, database migrations, and automated authorization tests.
- The development Docker Compose secret is not suitable for production.

## Project structure
```text
OpsPulse/
├── backend/
│   └── src/main/java/com/opspulse/
│       ├── controller/
│       ├── model/
│       ├── repository/
│       ├── service/
│       ├── dto/
│       ├── security/
│       ├── config/
│       ├── enums/
│       └── exception/
├── frontend/
│   └── src/
├── .github/workflows/
├── docker-compose.yml
└── README.md
```
