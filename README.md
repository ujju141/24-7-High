# 24×7 HIGH — AI-Powered Smart Bar, Lounge & Restaurant Platform

**"Where Every Hour Becomes an Experience."**

24×7 HIGH is a full-stack luxury hospitality management suite combining a customer-facing digital lounge experience, a 17-module operational administration & POS system, Firebase Authentication & Firestore RBAC persistence, and a dedicated **Gemini-powered AI Business Intelligence Advisor** for dynamic dataset profiling, machine learning algorithm selection, statistical diagnostics, and executive reporting.

---

## Key Features

### 1. Customer Lounge & Digital Menu
- **Complete Beverage & Culinary Catalog**:
  - **Alcoholic Beverages (10 Categories)**: Whisky, Vodka, Rum, Gin, Tequila, Brandy & Cognac, Beer, Wine, Cocktails, and Shots—complete with sub-varieties, ABV%, origin, tasting notes, food pairing suggestions, and standard serve volumes.
  - **Non-Alcoholic Beverages (5 Categories)**: Mocktails, Soft Drinks, Juices, Energy Drinks, and Water & Mixers.
  - **Food Menu**: Starters, Main Course, Snacks, and Desserts with Vegetarian, Non-Vegetarian, Vegan, and allergen filtering.
- **Compliance & Responsible Service**:
  - Client and profile-backed legal drinking age gate (configurable minimum age, default 21) prior to ordering alcoholic beverages.
  - Permitted alcohol service hours enforcement configured by venue settings (`24×7 HIGH` is a luxury brand identity and enforces real-world regulatory alcohol cutoffs).
- **Live Reservations & Events**:
  - Zone-based table reservations across 8 lounge zones (Regular, Premium, VIP, Couple Seating, Group Seating, Private Party, Outdoor Seating, Rooftop Seating) with Firestore transaction checks preventing double bookings.
  - Event pass booking with capacity tracking and happy-hour promo codes.
- **Customer Portal**: Order history, active reservations, loyalty points/tier, notifications, and venue feedback submission.

### 2. 17-Module Operations, POS & Back-Office Suite
- **Overview**: Real-time KPI summary, channel breakdown, low-stock alerts, and one-click Firestore demo catalog initialization for Managers/Admins.
- **POS & Orders**: Walk-in/table POS billing, Cash/UPI/Card/Online Gateway settlement, promo discounts, configurable GST calculation, printable invoices, workflow status transitions (`Placed → Confirmed → Preparing → Ready → Served → Completed`), authorized refunds, and automatic inventory deduction upon order completion.
- **Menu, Beverage & Food CRUD**: Full catalog creation, pricing, availability toggles, and deletion.
- **Reservations & Table Management**: Live floor state (`Available`, `Reserved`, `Occupied`, `Cleaning`), seating assignments, and booking approvals.
- **Events & Marketing**: Live DJ night/event scheduling, pass inventory, happy-hour rules, and promo codes.
- **Inventory & Suppliers**: Bottle/ingredient stock levels, minimum par alerts, and supplier purchase order tracking.
- **Employees & RBAC**: 11 hospitality staff roles with Super Admin role assignment (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CUSTOMER`).
- **Customers (CRM) & Finance**: Loyalty tier management (with isolated private PII subcollection), revenue/expense tracking, payment ledger, and tax reports.
- **Reports & Venue Settings**: Audit logs, saved AI executive reports, GST/service-charge configuration, and alcohol service hour windows.

### 3. 24×7 HIGH – AI Business Intelligence (10-Step Analytics Advisor)
- **Universal File Ingestion**: Drag-and-drop CSV (`papaparse`) and Excel `.xlsx`/`.xls` (`xlsx`) ingestion plus built-in hospitality sample datasets.
- **Automated Statistical Profiler**: Computes column types, missingness, unique counts, mean, median, mode, standard deviation, min, max, Q1, Q3, IQR, outlier counts, and an upper-triangular Pearson correlation matrix.
- **Gemini AI Advisor (`/api/ai/analyze-dataset` & `/api/ai/ask-advisor`)**:
  - Dynamically infers analytical objectives, problem type (`Regression`, `Classification`, `Clustering`, `Time-Series`, `Association`, `Descriptive BI`), and target/feature variables from dataset metadata—never hardcoding predictions.
  - Recommends and ranks suitable ML algorithms and statistical tests with explicit **pre-training guidance** (no fabricated post-training accuracy claims).
  - Surfaces grounded business insights, interactive Recharts visualizations (Bar, Histogram, Pie, Line, Scatter, Correlation Heatmap), interactive Q&A chat, Firestore report archiving, and multi-section **PDF Export** (`jspdf` + `jspdf-autotable`).
  - **Privacy by Design**: Only aggregated column statistics and anonymized metadata are sent to Gemini; raw PII fields are never transmitted.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend**: Express (`server.ts`) on port 3000 with Vite middleware (dev) and static serving (prod)
- **Database & Auth**: Firebase Authentication (Google Sign-In + Email/Password) & Cloud Firestore with strict RBAC Security Rules
- **AI Engine**: Google Gemini API (`@google/genai`) via server-side `/api/ai/*` routes
- **Data & Reporting**: `papaparse`, `xlsx`, `jspdf`, `jspdf-autotable`

---

## Environment & Setup

### 1. Environment Variables
Configure secrets in the platform Secrets manager or local environment (never commit real keys):
- `GEMINI_API_KEY`: Google Gemini API key used strictly server-side by `server.ts`.
- `APP_URL`: Hosted application URL.

See `.env.example` for reference.

### 2. Firebase Configuration & Security Rules
- Provisioned configuration lives in `/firebase-applet-config.json` (project ID & named Firestore database ID).
- RBAC & schema validation rules live in `/firestore.rules` and are validated against `@firebase/eslint-plugin-security-rules`:
  - `CUSTOMER`: Self-owned orders, reservations, profile/private PII, feedback, and notifications.
  - `STAFF`: Operational order status updates, table states, inventory stock checks, and reservations.
  - `MANAGER`: Menu/catalog CRUD, suppliers, purchase orders, employees, CRM loyalty updates, finance/expenses, events, marketing, and reports.
  - `SUPER_ADMIN`: Full system governance, role promotions (`users/{uid}.role`), and venue settings.
- Public registration always assigns `CUSTOMER` role; privileged roles must be assigned by a `SUPER_ADMIN`.

---

## Firestore Database Structure

| Collection | Purpose |
| :--- | :--- |
| `users` & `users/{uid}/private/pii` | User roles, loyalty metadata, age verification status, and isolated private contact details |
| `menu_beverages` | Alcoholic & non-alcoholic drink catalog |
| `menu_food` | Culinary menu items with dietary & allergen metadata |
| `tables` | Physical dining & lounge tables across 8 zones |
| `reservations` | Time-slot table bookings with double-booking transaction protection |
| `orders` | POS & customer orders (`Placed` → `Completed` / `Cancelled`) |
| `payments` | Settlement and refund records |
| `events` & `event_bookings` | Lounge events and guest pass bookings |
| `inventory`, `suppliers`, `purchases` | Par levels, vendor registry, and purchase orders |
| `employees`, `customers`, `expenses` | Staff directory, CRM loyalty tiers, and operating expenses |
| `promotions`, `feedback`, `notifications` | Promo offers, guest ratings, and user alerts |
| `analytics_reports`, `audit_logs`, `settings` | Archived AI BI reports, admin audit trail, and venue settings |

---

## Development & Deployment

```bash
# Install dependencies
npm install

# Start development server (Express + Vite on port 3000)
npm run dev

# Build production bundle
npm run build

# Start production server
npm start
```
