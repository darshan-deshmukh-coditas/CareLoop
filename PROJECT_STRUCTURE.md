# Project Structure and Scaffolding Guide: CareLoop Microservices

This document explains the architecture, directory layout, and file roles of the CareLoop Patient Care Coordination Platform. It is designed to help developer understanding and bootstrap the project's scaffolding.

---

## 1. Technology Stack & Dependencies

*   **Runtime Environment**: Node.js (with ESM configuration: `"type": "module"`)
*   **Language**: TypeScript (using `"module": "nodenext"` configuration)
*   **Compiler/Transpiler**: SWC (`@swc/core` and `@swc/cli`) / TSX for rapid local development execution
*   **Database & ORM**: PostgreSQL with Sequelize 6 (`sequelize`, `pg`, `pg-hstore`)
*   **Event Broker**: Redis (`redis` client)
*   **Real-time Layer**: Socket.io (`socket.io` and `socket.io-client`)
*   **AI Integration**: Google Gemini API (`@google/genai`)
*   **Communications**: AWS SES (`@aws-sdk/client-ses`) and AWS SNS (`@aws-sdk/client-sns`)
*   **Validation**: Zod (`zod`) for payload and configuration validations
*   **Authentication & Security**:
    *   **JWT**: `jsonwebtoken` (for client cookies and short-lived 30s internal tokens)
    *   **Parser & Security**: `cookie-parser` (Gateway reads auth cookies)

---

## 2. Directory Layout Tree (Monorepo Workspaces)

```text
careloop-platform/
├── package.json                 # Monorepo workspaces definition
├── tsconfig.json                # Root base TypeScript settings
├── .env                         # Shared system environment variables
└── packages/                    # Shared internal libraries (npm workspaces)
    │
    ├── shared-db/               # Shared PostgreSQL + Sequelize Database Package
    │   ├── package.json
    │   └── src/
    │       ├── connection.ts    # Configures Sequelize connection pool
    │       ├── associations.ts  # Defines model relations (Foreign keys)
    │       └── models/          # Sequelize models (User, Request, Review, etc.)
    │
    └── shared-common/           # Shared Types, Validators, and Signature helper library
        ├── package.json
        └── src/
            ├── types/           # Role and request definitions
            ├── validations/     # Zod request validation schemas
            ├── responses/       # Standard API response structures
            └── signature.ts     # Internal dynamic JWT signer/verifier
            
└── services/                    # Independent Microservices
    │
    ├── gateway/                 # 1. Ingress API Gateway (Port 5000)
    │   ├── package.json
    │   └── src/
    │       ├── index.ts         # Boots Express proxy and mounts auth check
    │       ├── proxy.ts         # Handles request forwarding & injects X-Internal-Token
    │       └── public/          # HTML/JS/CSS Frontend dashboard client assets
    │
    ├── auth-service/            # 2. Authentication & Profile Service (Port 5001)
    │   ├── package.json
    │   └── src/
    │       ├── index.ts
    │       ├── routes.ts        # Routes for login, verification, and profiles
    │       ├── service.ts       # OTP validation and JWT cookie generation logic
    │       └── repo.ts          # Queries database for user profiles
    │
    ├── appointment-service/     # 3. Appointment Request Service (Port 5002)
    │   ├── package.json
    │   └── src/
    │       ├── index.ts
    │       ├── routes.ts        # Request submission, scheduling, and rescheduling routes
    │       ├── service.ts       # Handles states, coordinator actions, and Redis publishes
    │       └── repo.ts          # Queries database for appointments and schedules
    │
    ├── intake-service/          # 4. Intelligent Intake Service (Port 5003)
    │   ├── package.json
    │   └── src/
    │       ├── index.ts         # Subscribes to Redis, coordinates workers
    │       ├── workers.ts       # Listens to appointment.submitted
    │       ├── service.ts       # Coordinates the 4 Gemini review operations
    │       └── reviewers/       # Prompt templates for Summary, Completeness, etc.
    │
    ├── websocket-service/       # 5. Live WebSocket Server (Port 5004)
    │   ├── package.json
    │   └── src/
    │       ├── index.ts         # Socket.io connection manager
    │       ├── socket-mgr.ts    # Grouping sockets into rooms (User/Coordinator)
    │       └── redis-sub.ts     # Translates Redis events and pushes to active sockets
    │
    └── notification-service/    # 6. AWS Notification Service (Port 5005)
        ├── package.json
        └── src/
            ├── index.ts         # Listens to Redis channels
            ├── aws-client.ts    # Configures SES & SNS
            ├── mailer.ts        # Formats HTML email templates
            └── fallback.ts      # Dev mode logging emails to terminal & disk
```

---

## 3. High-Level Architecture Patterns

### A. API Gateway proxy & Dynamic Token
To protect the internal services:
*   Only the **Gateway** (Port 5000) is exposed to incoming public traffic.
*   The Gateway checks the `authCookie` client JWT.
*   It then proxy the request to the backend microservice. During the proxy, it appends identity headers (`X-User-Id`, `X-User-Role`) and signs a short-lived internal JWT (`X-Internal-Token`) valid for 30 seconds.
*   Internal services use `internalAuthMiddleware` to verify the signature of `X-Internal-Token` and check its validity.

### B. Asynchronous Orchestration (Redis Events)
When transactions span services, we avoid cascading synchronous HTTP requests and write database updates locally, then emit events on Redis.
*   *Example:* Patient submits a request $\rightarrow$ `appointment-service` writes record as `submitted` $\rightarrow$ publishes event $\rightarrow$ `intake-service` starts running AI agents $\rightarrow$ completes and writes findings $\rightarrow$ publishes completion $\rightarrow$ `websocket-service` pushes update to Coordinator $\rightarrow$ `notification-service` dispatches email.

### C. Shared DB Models package
To keep database models DRY (Don't Repeat Yourself), database configuration and schemas are compiled in the `packages/shared-db` package. This package is imported directly by the services via monorepo workspace dependencies.
