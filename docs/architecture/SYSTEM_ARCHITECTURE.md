# SmartQueue System — System Architecture

> **Smart Appointment & Queue Management Platform**
> *Queue Smarter. Save Time.*

## 1. Architectural Style: Modular Monolith

SmartQueue is built as a **Modular Monolith** with a **Unified React + TypeScript Frontend** and an **Express + TypeScript + Prisma + Socket.IO Backend** connected to **Supabase (Cloud PostgreSQL)**.

This architecture gives us:
- Fast local development and simple deployment
- Strict module boundaries (16 domain modules in `backend/src/modules/`)
- Strong multi-tenant isolation (`organizationId` scoped on all tenant queries)
- Real-time synchronization across Staff, Reception, Customer Portal, and Display Screen via **Socket.IO**

---

## 2. High-Level System Diagram

```mermaid
flowchart TB
    subgraph Clients["Unified React + TypeScript Frontend (Vite + Tailwind CSS)"]
        LP["Landing & Auth"]
        CP["Customer Portal (/portal)"]
        SD["Staff Dashboard (/staff)"]
        RD["Receptionist Dashboard (/reception)"]
        OA["Org Admin Dashboard (/admin)"]
        SA["Super Admin Dashboard (/super-admin)"]
        DS["Display Screen (/display)"]
    end

    subgraph Backend["Modular Monolith Backend (Node.js + Express + TypeScript)"]
        API["REST API Layer (/api/v1)"]
        AUTH["JWT Auth & RBAC Middleware"]
        MOD["Domain Modules (Queues, Tickets, Appointments, Orgs, Analytics)"]
        WS["Socket.IO Real-Time Gateway"]
        NOTIF["Notification Service (In-App, Email, SMS)"]
    end

    subgraph Data["Cloud Data Layer (Supabase)"]
        PG["Supabase PostgreSQL (Prisma ORM)"]
        POOL["Supavisor Connection Pooler"]
    end

    Clients -->|HTTPS / JSON| API
    Clients <-->|WebSockets| WS
    API --> AUTH --> MOD
    MOD --> POOL --> PG
    MOD --> WS
    MOD --> NOTIF
```

---

## 3. Real-Time Queue Event Flow

When a staff agent clicks **Call Next**, every connected client updates immediately without a page refresh:

```mermaid
sequenceDiagram
    participant Staff as Staff Dashboard
    participant API as Express REST API
    participant DB as Supabase PostgreSQL
    participant IO as Socket.IO Server
    participant Display as Display Screen (TV)
    participant Customer as Customer Portal

    Staff->>API: POST /api/v1/tickets/call-next
    API->>DB: Transaction: Pick next ticket (Priority/FIFO), set status=CALLED
    DB-->>API: Updated ticket (e.g., A-025, Counter 03)
    API->>IO: Emit ticket:called to branch:<id> & ticket:<id>
    IO-->>Display: Update "Now Serving: A-025 → Counter 03" + Audio chime
    IO-->>Customer: Push live alert "It's your turn! Proceed to Counter 03"
    IO-->>Staff: Confirm active ticket & refresh waiting list
```

---

## 4. Complete Project Folder Structure

```text
Smart Queue System/
├── frontend/                           # Unified React + TypeScript + Tailwind SPA
│   ├── public/
│   │   └── assets/
│   │       └── smartqueue-logo.png     # Official SmartQueue Brand Logo
│   └── src/
│       ├── api/                        # Axios / fetch client & endpoint wrappers
│       ├── components/
│       │   ├── ui/                     # Reusable buttons, cards, modals, badges
│       │   ├── layout/                 # Sidebar, Topbar, RoleShell, BrandHeader
│       │   └── queue/                  # TicketCard, QueueStatusPill, LiveTicker
│       ├── context/                    # AuthContext, SocketContext, ThemeContext
│       ├── hooks/                      # useQueueSocket, useAuth, useAudioAnnounce
│       ├── pages/
│       │   ├── landing/                # Public landing & org directory
│       │   ├── auth/                   # Login, Register, Forgot Password
│       │   ├── customer-portal/        # /portal — Digital ticket, booking, live tracking
│       │   ├── staff-dashboard/        # /staff — Call Next, Recall, Skip, Transfer, Complete
│       │   ├── receptionist-dashboard/ # /reception — Walk-in registration & check-in
│       │   ├── org-admin/              # /admin — Branches, Depts, Services, Staff, Analytics
│       │   ├── super-admin/            # /super-admin — Organizations, Plans, Global Stats
│       │   └── display-screen/         # /display — Fullscreen TV signage + audio calls
│       ├── routes/                     # ProtectedRoute & RoleGuard definitions
│       ├── services/                   # Socket.IO client & audio synthesizer
│       ├── types/                      # Shared TypeScript interfaces
│       └── utils/                      # Formatters, wait-time calculators
│
├── backend/                            # Node.js + Express + TypeScript + Prisma + Socket.IO
│   ├── prisma/
│   │   ├── schema.prisma               # Complete Supabase PostgreSQL schema
│   │   └── seed.ts                     # Demo data (Hospital, Bank, Users, Queues)
│   ├── src/
│   │   ├── config/                     # env, prisma client, cors, logger
│   │   ├── middleware/                 # auth, rbac, tenantGuard, validate (Zod), rateLimit
│   │   ├── sockets/                    # Socket.IO room handlers & event emitters
│   │   ├── utils/                      # JWT helpers, ticket number generator, errors
│   │   └── modules/
│   │       ├── auth/                   # Login, Register, Refresh, Profile
│   │       ├── organizations/          # Tenant CRUD & settings
│   │       ├── branches/               # Branch management
│   │       ├── departments/            # Department management
│   │       ├── services/               # Service definitions & ticket prefixes
│   │       ├── queues/                 # Queue sessions & counters
│   │       ├── tickets/                # FIFO/Priority engine, Call/Recall/Skip/Transfer
│   │       ├── appointments/           # Slot booking, reschedule, check-in
│   │       ├── staff/                  # Employee management & counter assignment
│   │       ├── customers/              # Customer profiles & history
│   │       ├── notifications/          # In-app, Email, SMS hooks
│   │       ├── display/                # Public display feed endpoints
│   │       ├── analytics/              # Wait time, service time, peak hours, exports
│   │       ├── feedback/               # Post-service ratings & comments
│   │       ├── audit-logs/             # Immutable system activity trail
│   │       └── subscriptions/          # SaaS plans (Free, Starter, Pro, Enterprise)
│   └── tests/                          # Unit & integration tests
│
├── database/
│   └── sql/
│       └── rls-policies.sql            # Supabase Row-Level Security defense-in-depth SQL
│
└── docs/
    ├── architecture/SYSTEM_ARCHITECTURE.md
    ├── database/ER_DIAGRAM.md
    ├── api/API_SPECIFICATION.md
    ├── design/BRAND_AND_UI_GUIDE.md
    └── requirements/
```

---

## 5. Multi-Tenancy & Security Model

1. **Authentication:** JWT Access & Refresh tokens with `bcrypt` password hashing.
2. **Role-Based Access Control (RBAC):** 6 core roles:
   - `SUPER_ADMIN`
   - `ORG_ADMIN`
   - `STAFF`
   - `RECEPTIONIST`
   - `CUSTOMER`
   - `DISPLAY` (read-only public/token-scoped signage feed)
3. **Tenant Isolation:** Every tenant-owned record carries `organizationId`. Express middleware enforces `req.user.organizationId` on all organization-scoped reads and writes, preventing cross-organization data leaks.
4. **Supabase Defense-in-Depth:** Row-Level Security (RLS) is enabled on all `public` tables in Supabase so tables are never accidentally exposed via the PostgREST Data API.
5. **Concurrency Safety:** Ticket numbers (e.g., `A-025`) are issued inside a PostgreSQL transaction using atomic counter increments + `@@unique([queueSessionId, ticketNumber])` so two simultaneous requests never generate duplicate ticket numbers.
