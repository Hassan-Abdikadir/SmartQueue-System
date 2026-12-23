# SmartQueue System — REST API & Socket.IO Specification

Base URL: `/api/v1`
Authentication: `Authorization: Bearer <access_token>`

---

## 1. REST API Endpoints

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a customer or new organization owner |
| `POST` | `/auth/login` | Public | Authenticate and receive JWT access + refresh tokens |
| `POST` | `/auth/refresh` | Public | Rotate access token |
| `GET` | `/auth/me` | Authenticated | Return current user profile, role, and organization |

### Organizations & Subscriptions (`/api/v1/organizations`, `/api/v1/subscriptions`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/organizations` | Public / Super Admin | List active organizations (directory or full admin view) |
| `POST` | `/organizations` | Super Admin | Create a new tenant organization |
| `PATCH` | `/organizations/:id` | Super Admin / Org Admin | Update organization profile, branding, or status |
| `GET` | `/subscriptions` | Public / Super Admin | List SaaS subscription tiers |

### Branches, Departments & Services
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/branches?organizationId=...` | Public / Auth | List branches for an organization |
| `POST` | `/branches` | Org Admin | Create branch |
| `GET` | `/departments?branchId=...` | Public / Auth | List departments in a branch |
| `POST` | `/departments` | Org Admin | Create department |
| `GET` | `/services?branchId=...` | Public / Auth | List available services & estimated wait times |
| `POST` | `/services` | Org Admin | Create service (prefix, avg duration, daily limit) |

### Queue & Ticket Engine (`/api/v1/tickets`, `/api/v1/queues`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/queues/live/:branchId` | Public / Auth | Live queue snapshot: now serving, waiting list, active counters, EWT |
| `POST` | `/tickets` | Customer / Reception | Issue a new digital or walk-in ticket (atomic sequence) |
| `GET` | `/tickets/my` | Customer | Customer's active ticket & history |
| `POST` | `/tickets/call-next` | Staff | Call next waiting ticket (Priority + FIFO) to staff counter |
| `POST` | `/tickets/:id/serve` | Staff | Transition ticket from `CALLED` → `SERVING` |
| `POST` | `/tickets/:id/recall` | Staff | Re-announce `CALLED` or `SKIPPED` ticket on display screen |
| `POST` | `/tickets/:id/skip` | Staff | Mark ticket `SKIPPED` |
| `POST` | `/tickets/:id/transfer` | Staff | Transfer ticket to another service/department |
| `POST` | `/tickets/:id/complete` | Staff | Mark ticket `COMPLETED` and record service duration |
| `POST` | `/tickets/:id/cancel` | Customer / Reception | Cancel a waiting ticket |

### Appointments (`/api/v1/appointments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/appointments/slots?branchId=&serviceId=&date=` | Public / Customer | Get available time slots for a date |
| `POST` | `/appointments` | Customer / Reception | Book an appointment |
| `GET` | `/appointments` | Auth | List appointments (scoped by role/org) |
| `POST` | `/appointments/:id/check-in` | Reception / Customer | Check in appointment and convert into a priority queue ticket |
| `PATCH` | `/appointments/:id/cancel` | Customer / Reception | Cancel an appointment |

### Staff, Counters, Analytics, Notifications & Feedback
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET/POST` | `/staff` | Org Admin | List and create staff/receptionist accounts |
| `GET/POST/PATCH` | `/queues/counters` | Org Admin / Staff | Manage counters & assign active staff |
| `GET` | `/analytics/overview` | Org Admin / Super Admin | KPI metrics, peak hours, staff & department performance |
| `GET` | `/analytics/export?format=csv|json` | Org Admin | Export reports |
| `GET` | `/notifications` | Auth | Fetch user notifications |
| `POST` | `/feedback` | Customer | Submit 1–5 star rating and comment for a completed ticket |
| `GET` | `/audit-logs` | Org Admin / Super Admin | Paginated audit trail |

---

## 2. Socket.IO Real-Time Protocol

### Rooms
- `branch:<branchId>` — Joined by Display Screens, Staff, Receptionists, and Org Admins viewing that branch.
- `ticket:<ticketId>` — Joined by a Customer actively tracking their ticket.
- `user:<userId>` — Personal notification channel for authenticated users.

### Server → Client Events
| Event | Payload | Consumers |
|---|---|---|
| `queue:updated` | `{ branchId, summary, waitingTickets, servingTickets }` | Staff, Reception, Display, Portal |
| `ticket:called` | `{ ticketNumber, counterName, serviceName, customerName, audioText }` | Display Screen (triggers chime/TTS), Customer Portal |
| `ticket:recalled` | `{ ticketNumber, counterName, serviceName }` | Display Screen, Customer Portal |
| `ticket:status_changed` | `{ ticketId, ticketNumber, status, peopleAhead, estimatedWaitMin }` | Customer Portal |
| `notification:new` | `{ id, title, message, type, createdAt }` | User Bell / Toast |

### Client → Server Events
| Event | Payload | Purpose |
|---|---|---|
| `join:branch` | `{ branchId }` | Subscribe to live branch queue events |
| `join:ticket` | `{ ticketId }` | Subscribe to personal ticket position updates |
| `join:user` | `{ userId }` | Subscribe to personal notifications |
