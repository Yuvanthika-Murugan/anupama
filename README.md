# Anupama Finance — Gold Loan Management System

A modern, mobile-responsive gold loan management platform built for small finance businesses.

## Features

- **Customer Management** — Add customers with photo, Aadhaar, PAN, and address details
- **Loan Applications** — Create applications with gold item details and jewel photos
- **Active Loans** — Track all disbursed loans with live status (active / due / overdue / closed)
- **Collections** — Record interest, principal, and closure payments with auto daybook entries
- **Day Book** — Daily income and expense ledger
- **Reports** — Business analytics and summaries
- **Role-based Access** — Admin and Staff roles; first signup becomes Super Admin
- **Sanction Letter** — Auto-generate printable PDF loan sanction letters with customer and gold item photos

## Tech Stack

- **Frontend** — React 19, TanStack Router (file-based), Tailwind CSS v4, Radix UI / shadcn
- **Backend** — Supabase (Postgres + Auth + Row Level Security)
- **Build** — Vite 8, TypeScript

## Getting Started

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project

### Setup

```bash
# Install dependencies
npm install

# Copy env and fill in your Supabase credentials
cp .env.example .env

# Run migrations (requires Supabase CLI)
supabase db push

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — the first account to register becomes **Super Admin**.

### Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key |

## Project Structure

```
src/
├── routes/
│   ├── auth.tsx              # Login / signup page
│   ├── _authenticated.tsx    # App shell (header + sidebar + bottom nav)
│   └── _authenticated/
│       ├── dashboard.tsx     # Overview stats + charts
│       ├── customers.tsx     # Customer master
│       ├── applications.tsx  # Loan applications + approval
│       ├── loans.tsx         # Active loans list
│       ├── collections.tsx   # Payment collections
│       ├── daybook.tsx       # Daily ledger
│       ├── reports.tsx       # Reports
│       └── users.tsx         # User & role management (admin only)
├── components/
│   ├── app-sidebar.tsx       # Desktop sidebar navigation
│   └── mobile-nav.tsx        # Mobile bottom navigation bar
└── integrations/supabase/    # Supabase client + types
```

## Mobile App Experience

The UI is fully responsive with a native-app-like layout:
- **Bottom navigation bar** on mobile (Home, Customers, Loans, Collect, More)
- **Branded header** with page title, user avatar, and role badge
- **Card-based list views** on mobile instead of tables
- Safe-area insets for iPhone home bar

## License

Private — Anupama Finance. All rights reserved.
