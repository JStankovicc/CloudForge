# CloudForge

Full-stack cloud virtual machine management simulator with granular RBAC, asynchronous lifecycle orchestration, real-time WebSocket status updates, scheduled operations, and transactional error auditing.

![Java 17](https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white)
![Spring Boot 3.5](https://img.shields.io/badge/Spring%20Boot-3.5.9-6DB33F?logo=springboot&logoColor=white)
![Angular 16](https://img.shields.io/badge/Angular-16.2-DD0031?logo=angular&logoColor=white)
![MySQL 8](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSocket-STOMP%20%2F%20SockJS-010101?logo=socketdotio&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

## Overview

**CloudForge** models a cloud compute control plane where operators and administrators can provision, filter, control, schedule, and decommission virtual machines. Every state change runs asynchronously with real-time updates streamed to connected clients over STOMP/SockJS.

## Architecture

```mermaid
flowchart LR
    UI["Angular 16 SPA\n(Bootstrap 5 + RxJS)"]
    NGINX["Nginx\n(SPA + Reverse Proxy)"]
    API["Spring Boot 3.5 API\n(AOP JWT + REST)"]
    WS["STOMP / SockJS\n(/api/ws)"]
    EXEC["MachineOperationExecutor\n(@Async + TaskScheduler)"]
    DB[("MySQL 8.0\n(H2 for Tests)")]

    UI -->|HTTP / REST| NGINX
    UI <-->|WebSocket| NGINX
    NGINX -->|/api/**| API
    NGINX -->|/api/ws| WS
    API --> DB
    API --> EXEC
    EXEC --> DB
    EXEC -->|Status Broadcast| WS
```

Design choices:

- **AOP RBAC (`@RequiresPermission`)**: Custom Spring AOP aspect validates HMAC-SHA256 JWT tokens and enforces 11 fine-grained permissions at controller method level.
- **Password hashing & stateless auth**: Passwords are stored with `BCryptPasswordEncoder` (`spring-security-crypto`). Signed JWTs carry user identity and permission claims.
- **Async state machine with locking**: `START`, `STOP`, and `RESTART` requests immediately commit an intermediate state (`STARTING`, `STOPPING`, `RESTARTING`), return a response, and finish asynchronously inside `MachineOperationExecutor`. A `ConcurrentHashMap.newKeySet()` prevents overlapping operations on the same machine.
- **Per-session WebSocket tracking**: Live status updates are broadcast on `/topic/machine-status`. Subscriptions are tracked per STOMP session ID and removed on disconnect so one user closing a tab never drops updates for others.
- **One-shot task scheduling**: Future operations are scheduled on Spring's `TaskScheduler` with exact `Instant` triggers.
- **Isolated error audit logs**: Invalid or conflicting immediate and scheduled operations are persisted using `Propagation.REQUIRES_NEW` so records survive rollbacks and async failures.
- **Pessimistic locking on user edits**: User and permission updates use `PESSIMISTIC_WRITE` locks to avoid lost updates under concurrent edits.
- **Server-side search & pagination**: Dynamic JPQL filtering by name, status, owner, and creation date range, with ownership scoping enforced server-side.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 3.5.9, Spring Data JPA, Spring WebSocket (STOMP/SockJS), Spring AOP, JJWT 0.12.3, Lombok, BCrypt |
| **Frontend** | Angular 16.2, TypeScript 5.1, RxJS 7.8, Bootstrap 5.3, `@stomp/stompjs`, `sockjs-client` |
| **Database** | MySQL 8.0 (runtime), H2 in-memory (tests) |
| **Testing** | JUnit 5, Spring Boot Test, Karma & Jasmine |
| **DevOps** | Docker, Docker Compose, multi-stage builds, Nginx |

## Permissions (RBAC)

| Permission | Description |
| :--- | :--- |
| `READ_USERS` | View the user list and user details |
| `CREATE_USERS` | Register new accounts and assign permissions |
| `UPDATE_USERS` | Edit user profiles, passwords, and permissions |
| `DELETE_USERS` | Delete other user accounts (self-deletion blocked) |
| `SEARCH_MACHINES` | Browse, filter, and inspect machines and error logs |
| `CREATE_MACHINE` | Provision new machines in `STOPPED` state |
| `START_MACHINE` | Start `STOPPED` machines (immediate or scheduled) |
| `STOP_MACHINE` | Stop `RUNNING` machines (immediate or scheduled) |
| `RESTART_MACHINE` | Restart `RUNNING` machines (immediate or scheduled) |
| `DESTROY_MACHINE` | Soft-delete `STOPPED` machines |
| `ADMIN_ALL_MACHINES` | View and manage all users' machines and error logs |

## API & WebSocket Reference

Base path: `/api`. All endpoints except `/auth/login` require `Authorization: Bearer <token>`.

### Authentication & Users

| Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Public | Authenticate and receive a JWT |
| `POST` | `/auth/register` | `CREATE_USERS` | Create a new user with permissions |
| `GET` | `/users` | `READ_USERS` | List all users |
| `GET` | `/users/{id}` | `READ_USERS` | Get user details and permissions |
| `PUT` | `/users/{id}` | `UPDATE_USERS` | Update user profile and permissions |
| `DELETE` | `/users/{id}` | `DELETE_USERS` | Delete a user (self-deletion blocked) |

### Machines & Error Logs

| Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/machines` | `SEARCH_MACHINES` | Paginated list of accessible active machines |
| `POST` | `/machines/search` | `SEARCH_MACHINES` | Filter by name, status, owner, and date range |
| `POST` | `/machines` | `CREATE_MACHINE` | Provision a new machine (`STOPPED`) |
| `POST` | `/machines/{id}/start` | `START_MACHINE` | Start immediately or schedule with `scheduledDate` |
| `POST` | `/machines/{id}/stop` | `STOP_MACHINE` | Stop immediately or schedule with `scheduledDate` |
| `POST` | `/machines/{id}/restart` | `RESTART_MACHINE` | Restart immediately or schedule with `scheduledDate` |
| `DELETE` | `/machines/{id}` | `DESTROY_MACHINE` | Soft-delete a `STOPPED` machine |
| `GET` | `/machines/errors` | `SEARCH_MACHINES` | Error logs for all accessible machines |
| `GET` | `/machines/{id}/errors` | `SEARCH_MACHINES` | Error logs for a specific machine |

### WebSocket (STOMP over SockJS)

- **Endpoint**: `/api/ws`
- **Status topic**: `/topic/machine-status` (`{ "machineId": 1, "status": "RUNNING" }`)
- **Subscribe visible machines**: `/app/subscribe-machines` (`{ "machineIds": [1, 2, 3] }`)
- **Unsubscribe machines**: `/app/unsubscribe-machines` (`{ "machineIds": [1, 2, 3] }`)

## Getting Started

### Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:4200
- Backend API: http://localhost:8080/api
- MySQL: `localhost:3306`

### Manual Local Setup

Prerequisites: Java 17+, Node.js 20 LTS, MySQL 8.0.

1. Create the database (or override `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`):
   ```sql
   CREATE DATABASE IF NOT EXISTS cloudforge;
   ```
2. Start the backend:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
3. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm start
   ```
4. Open http://localhost:4200.

## Demo Accounts

Sample machines, error logs, and three demo accounts are seeded automatically on startup (also available as quick-fill buttons on the login screen):

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@cloudforge.dev` | `admin123` | All 11 permissions |
| **Operator** | `operator@cloudforge.dev` | `operator123` | Machine operations on owned instances |
| **No Permissions** | `viewer@cloudforge.dev` | `viewer123` | None (access restriction demo) |

## Running Tests

Backend (JUnit 5 + H2 in-memory DB, no MySQL needed):

```bash
cd backend
./mvnw clean test
```

Frontend (Karma + Jasmine):

```bash
cd frontend
npm test
```

## Project Structure

```text
.
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/cloudforge/
│       │   ├── annotation/    # @RequiresPermission
│       │   ├── aspect/        # JwtAuthAspect
│       │   ├── config/        # CORS, WebSocket, BCrypt, DataInitializer
│       │   ├── controller/    # REST & STOMP controllers
│       │   ├── dto/           # Request & response DTOs
│       │   ├── exception/     # GlobalExceptionHandler
│       │   ├── model/         # JPA entities & enums
│       │   ├── repository/    # Spring Data repositories
│       │   └── service/       # Services, async executor, JWT, WebSocket
│       └── test/              # H2 config & JUnit 5 tests
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── angular.json
│   └── src/
│       ├── environments/      # Dev & prod API/WS config
│       └── app/
│           ├── components/    # Login, Header, Machines, Users, Errors
│           ├── pipes/         # Status, Operation, Permission, Date, User
│           └── services/      # Auth, Guards, Interceptor, Machine, User, WS
├── docker-compose.yml
├── .env.example
└── README.md
```

## Author

**Jovan Stanković** — [github.com/JStankovicc/CloudForge](https://github.com/JStankovicc/CloudForge)
