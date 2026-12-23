# SmartQueue System — Brand & UI Design Guide

## 1. Official Brand Identity

- **Name:** SmartQueue
- **Subtitle:** Smart Appointment & Queue Management
- **Tagline:** *Queue Smarter. Save Time.*
- **Logo Asset:** `frontend/public/assets/smartqueue-logo.png`

---

## 2. Color Palette

| Token | Name | Hex | Usage |
|---|---|---|---|
| `--color-royal-purple` | **Royal Purple** | `#5900E8` | Primary brand color, active nav states, primary buttons, headings |
| `--color-electric-violet` | **Electric Violet** | `#9200F5` | Gradient mid-stop, hover states, focus rings, highlight badges |
| `--color-vibrant-orange` | **Vibrant Orange** | `#FF6500` | Primary CTA accents, "Call Next" action, live badges, urgent priority |
| `--color-golden-amber` | **Golden Amber** | `#FFB000` | Warm gradient end-stop, warning/waiting states, star ratings |
| `--color-deep-navy` | **Deep Navy** | `#0F0A2E` | Primary dark text, Display Screen background, high-contrast headers |
| `--color-surface` | **Soft Canvas** | `#F8F7FC` | Light dashboard background with subtle purple tint |

### Brand Gradients
- **Primary Brand Gradient:** `linear-gradient(135deg, #5900E8 0%, #9200F5 50%, #FF6500 100%)`
- **Action Pill Gradient (from logo):** `linear-gradient(90deg, #5900E8 0%, #9200F5 40%, #FF6500 80%, #FFB000 100%)`
- **Warm CTA Gradient:** `linear-gradient(135deg, #FF6500 0%, #FFB000 100%)`

---

## 3. Unified Frontend Routes & 6 Role Dashboards

| Route | Role / Audience | Key UI Features |
|---|---|---|
| `/` | Public | Brand hero, live queue preview widget, organization selector, pricing plans |
| `/login`, `/register` | Public | Branded auth screens + quick demo role switcher for testing |
| `/portal` | **Customer Portal** | Pick org/branch/service, get instant digital ticket (`A-025`), live queue tracker, book appointments, history & feedback |
| `/staff` | **Staff / Agent Dashboard** | Assigned counter selector, giant active ticket card, **Call Next**, **Start Serving**, **Recall**, **Skip**, **Transfer**, **Complete**, waiting queue list |
| `/reception` | **Receptionist Dashboard** | Fast walk-in customer ticket issuer, appointment check-in scanner/search, cancel/manage today's queue |
| `/admin` | **Organization Admin** | KPI cards, Recharts analytics (hourly load, wait times, staff performance), Branches, Departments, Services, Counters, Employees, Queue Rules |
| `/super-admin` | **Super Admin** | Platform-wide metrics, Organizations management, Subscriptions/Plans, Global system monitor & Audit logs |
| `/display` | **Display Screen (TV)** | High-contrast dark-navy fullscreen signage, giant **Now Serving** (`A-025 → Counter 03`), **Up Next** ticker, live clock, Web Speech API audio announcement toggle |

---

## 4. Typography & Visual Polish

- **Font Family:** `Plus Jakarta Sans` / `Inter` for clean geometric readability; tabular numerals (`font-variant-numeric: tabular-nums`) for all ticket numbers (`A-025`) and wait-time counters.
- **Cards:** Crisp white cards with `1px solid #ECE9F8`, rounded-2xl corners, and soft purple-tinted shadows.
- **Status Pills:**
  - `WAITING` → Golden Amber (`#FFB000`)
  - `CALLED` → Vibrant Orange (`#FF6500`) with subtle pulse animation
  - `SERVING` → Royal Purple (`#5900E8`)
  - `COMPLETED` → Emerald (`#10B981`)
  - `SKIPPED` / `CANCELLED` → Slate / Rose
