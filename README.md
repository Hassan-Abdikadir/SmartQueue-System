# SmartQueue System

> **Smart Appointment & Queue Management Platform**
> *Queue Smarter. Save Time.*

![SmartQueue Logo](frontend/public/assets/smartqueue-logo.png)

## Overview

**SmartQueue** is a modern, multi-tenant Full-Stack SaaS platform for managing digital queues, scheduled appointments, service counters, real-time display screens, and operational analytics for Hospitals, Banks, Universities, Government Offices, and Telecom centers.

### Brand Palette
- **Royal Purple:** `#5900E8`
- **Electric Violet:** `#9200F5`
- **Vibrant Orange:** `#FF6500`
- **Golden Amber:** `#FFB000`

### Technology Stack
- **Frontend:** Unified React + TypeScript + Vite + Tailwind CSS + Socket.IO Client + Recharts
- **Backend:** Node.js + Express + TypeScript (Modular Monolith) + Socket.IO + Zod + JWT
- **Database:** Supabase (Cloud PostgreSQL) + Prisma ORM

---

## 6 Role Dashboards (Unified Frontend)

| Portal | Route | Purpose |
|---|---|---|
| **Customer Portal** | `/portal` | Issue digital tickets, book appointments, track live queue position, submit feedback |
| **Staff / Agent Dashboard** | `/staff` | Call Next, Start Serving, Recall, Skip, Transfer, Complete service |
| **Receptionist Dashboard** | `/reception` | Register walk-in customers, issue tickets, check in appointments |
| **Org Admin Dashboard** | `/admin` | Manage branches, departments, services, staff, counters & view analytics |
| **Super Admin Dashboard** | `/super-admin` | Manage organizations, SaaS subscriptions, global analytics & audit logs |
| **Display Screen (TV)** | `/display` | Fullscreen real-time waiting room signage with audio ticket announcements |

---

## Documentation Index

- [System Architecture & Folder Structure](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Database Design & ER Diagram](docs/database/ER_DIAGRAM.md)
- [REST API & Socket.IO Specification](docs/api/API_SPECIFICATION.md)
- [Brand & UI Design Guide](docs/design/BRAND_AND_UI_GUIDE.md)
- [Prisma Schema (Supabase PostgreSQL)](backend/prisma/schema.prisma)
- [Supabase RLS Security SQL](database/sql/rls-policies.sql)

---

## Developer

- **Author:** Hassan-Abdikadir
- **Repository:** `SmartQueue-System`
