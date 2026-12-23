# SmartQueue System — Database Design & ER Diagram

SmartQueue runs on **Supabase (Cloud PostgreSQL)** managed with **Prisma ORM**.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    SUBSCRIPTIONS ||--o{ ORGANIZATIONS : "plans"
    ORGANIZATIONS ||--o{ BRANCHES : "owns"
    ORGANIZATIONS ||--o{ USERS : "belongs_to"
    ORGANIZATIONS ||--o{ AUDIT_LOGS : "records"

    BRANCHES ||--o{ DEPARTMENTS : "contains"
    BRANCHES ||--o{ QUEUE_COUNTERS : "has"
    BRANCHES ||--o{ QUEUE_SESSIONS : "runs"

    DEPARTMENTS ||--o{ SERVICES : "offers"
    DEPARTMENTS ||--o{ EMPLOYEES : "assigns"

    USERS ||--o| EMPLOYEES : "profile"
    USERS ||--o| CUSTOMERS : "profile"
    USERS ||--o{ NOTIFICATIONS : "receives"

    EMPLOYEES ||--o{ QUEUE_COUNTERS : "operates"
    SERVICES ||--o{ APPOINTMENTS : "booked_for"
    SERVICES ||--o{ QUEUE_TICKETS : "served_for"

    CUSTOMERS ||--o{ APPOINTMENTS : "books"
    CUSTOMERS ||--o{ QUEUE_TICKETS : "holds"
    CUSTOMERS ||--o{ FEEDBACK : "submits"

    QUEUE_SESSIONS ||--o{ QUEUE_TICKETS : "contains"
    QUEUE_COUNTERS ||--o{ QUEUE_TICKETS : "serves"
    APPOINTMENTS ||--o| QUEUE_TICKETS : "checks_in_as"
    QUEUE_TICKETS ||--o| FEEDBACK : "rated_by"
```

---

## 2. Core Tables Summary

| # | Table | Purpose | Key Constraints & Indexes |
|---|---|---|---|
| 1 | `subscriptions` | SaaS plans (`FREE`, `STARTER`, `PROFESSIONAL`, `ENTERPRISE`) | Unique `slug` |
| 2 | `organizations` | Multi-tenant organizations (Hospitals, Banks, etc.) | Unique `slug`, FK `subscription_id` |
| 3 | `branches` | Physical locations/branches of an organization | Index `(organization_id, is_active)` |
| 4 | `departments` | Functional units inside a branch | Index `(branch_id)` |
| 5 | `services` | Bookable/queueable services with ticket prefix (`A`, `B`, `C`) | Unique `(department_id, prefix)` |
| 6 | `users` | Auth accounts with `role` (`SUPER_ADMIN`, `ORG_ADMIN`, `STAFF`, `RECEPTIONIST`, `CUSTOMER`) | Unique `email`, Index `(organization_id, role)` |
| 7 | `employees` | Staff & receptionist profiles linked to branch/department | Unique `user_id`, Index `(branch_id)` |
| 8 | `customers` | Customer profiles (registered or walk-in) | Unique `user_id` (nullable for walk-ins), Index `(phone)` |
| 9 | `queue_counters` | Service windows/desks (`Counter 01`, `Counter 02`) | Unique `(branch_id, number)` |
| 10 | `queue_sessions` | Daily active queue session per branch/service with atomic `last_ticket_seq` | Unique `(branch_id, service_id, session_date)` |
| 11 | `queue_tickets` | Individual queue tickets (`A-025`) with full lifecycle timestamps | Unique `(queue_session_id, ticket_number)`, Index `(queue_session_id, status, priority, created_at)` |
| 12 | `appointments` | Scheduled appointments with time slots and check-in tracking | Index `(branch_id, appointment_date, status)` |
| 13 | `notifications` | In-app, Email, SMS delivery log | Index `(user_id, is_read)` |
| 14 | `feedback` | Customer post-service rating (1-5) & comments | Unique `ticket_id` |
| 15 | `audit_logs` | Security & operational audit trail | Index `(organization_id, created_at)` |

---

## 3. Ticket Lifecycle & Queue Algorithms

### Ticket Status State Machine
```mermaid
stateDiagram-v2
    [*] --> WAITING : Issued (Portal / Reception / Check-in)
    WAITING --> CALLED : Staff clicks Call Next
    CALLED --> SERVING : Customer arrives at counter
    CALLED --> SKIPPED : Staff skips (no response)
    CALLED --> NO_SHOW : Marked no-show
    SKIPPED --> CALLED : Staff recalls ticket
    SERVING --> COMPLETED : Service finished
    SERVING --> TRANSFERRED : Transferred to another service/counter
    WAITING --> CANCELLED : Cancelled by customer or reception
```

### Supported Queue Ordering
1. **FIFO (`NORMAL` priority):** Ordered by `created_at ASC`.
2. **Priority Queue (`VIP`, `URGENT`, `ELDERLY`):** Higher `priorityWeight` is selected before lower weights, then `created_at ASC`.
3. **Appointment Queue:** Checked-in appointments receive elevated priority weight so scheduled customers are called on time.
4. **Estimated Wait Time (EWT):**
   $$\text{EWT} = \left\lceil \frac{\text{People Ahead}}{\max(\text{Active Counters}, 1)} \right\rceil \times \text{Avg Service Minutes}$$

---

## 4. Supabase PostgreSQL Best Practices Applied

1. **Dual Connection Strings for Prisma:**
   - `DATABASE_URL` → Supabase **Transaction Pooler** (`port 6543`, `?pgbouncer=true`) for runtime queries.
   - `DIRECT_URL` → Supabase **Direct / Session Connection** (`port 5432`) for `prisma migrate` and `prisma db push`.
2. **UUID Primary Keys & Timestamptz:** All IDs use `UUID` (`@default(uuid())`) and timestamps use timezone-aware `TIMESTAMPTZ`.
3. **Composite Indexes on Hot Paths:** Every foreign key and queue lookup path (`status + priority + created_at`) is indexed to prevent sequential scans.
4. **Row-Level Security (RLS):** Enabled on all `public` tables via `database/sql/rls-policies.sql` so PostgREST cannot leak tenant data.
