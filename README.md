# Share a Meal — Surplus Food Rescue & Donation Platform

Share a Meal is a mobile-first web application that connects food donors (restaurants, caterers, grocery stores, and households) with verified NGOs, shelters, food banks, and community kitchens to rescue surplus food before it expires.

## Features

- **Role-Based Access Control**: Donor, Receiver (NGO), Volunteer, and Admin roles enforced on both the UI and backend API routes.
- **Authentication & Onboarding**: Email/password signup, login, password reset, role-specific onboarding (donor type/address, NGO verification documents/status, volunteer vehicle/area), and an interactive **Demo Mode** for each role.
- **Food Listing & Safety**: Category, dietary tags, explicit allergen disclosure (with an "allergen information unknown" option), storage requirements (`hot`, `chilled`, `frozen`, `room_temperature`), prepared/best-before timestamps, strict validation that `pickupDeadline <= bestBeforeAt`, and required donor safety confirmation.
- **Discovery Feed**: Search, multi-facet filters (category, dietary, exclude allergen, storage, status), sorting (`expiring_soonest`, `nearest`, `newest`), and List/Map view toggle.
- **Atomic Claiming & Status Tracking**: Full or partial quantity claims protected by server-side locking (`claim_food_listing` PostgreSQL RPC / mutex lock) to prevent overbooking, `Available → Claimed → Picked Up → Delivered` lifecycle, cancellation with quantity restoration, and automatic expiration at pickup deadline.
- **Protected Pickup Contact**: Donor pickup contact name and phone are redacted server-side unless viewed by the donor, assigned claimant/volunteer, or admin.
- **Volunteer Delivery Board & Admin Console**: Optional volunteer delivery coordination, NGO verification queue, listing reports, moderation, and audit log.

## Setup & Running Locally

### 1. Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Share a Meal works out of the box in **Demo / Local Store Mode** (persisted to `data/foodloop-store.json`) even before connecting a Supabase project. To connect Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FOODLOOP_SESSION_SECRET`

### 2. Database Schema & Migrations (Supabase)

Run the SQL migration in `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor or via Supabase CLI:

```bash
supabase db push
```

This creates all tables (`profiles`, `organizations`, `food_listings`, `claims`, `listing_status_history`, `notifications`, `volunteer_tasks`, `reports`, `audit_events`), indexes, Row Level Security (RLS) policies, the atomic `claim_food_listing` RPC, and `expire_overdue_listings()`.

### 3. Install & Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Use **Explore in Demo Mode** on `/login` to test Donor, Approved NGO, Pending NGO, Volunteer, and Admin workflows.
                                                                                                                       
