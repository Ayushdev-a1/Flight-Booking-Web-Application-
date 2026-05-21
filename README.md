# Flight Management Web App

A responsive flight management Progressive Web App built for the internship technical assignment. The app lets authenticated passengers search flights, select seats, enter passenger details, confirm bookings, reschedule trips, cancel bookings, and view cached booking data offline.

## Tech Stack

- Next.js 14 App Router
- TypeScript
- Supabase PostgreSQL, Auth, RLS, RPC, and Realtime
- Zustand with `persist`
- Tailwind CSS
- `next-pwa` for installability and offline support
- Lucide React icons

## Features

- Flight search by origin, destination, date, passenger count, and class
- Server-rendered flight results using Supabase server client
- Interactive aircraft seat map with economy, business, and first class zones
- Live seat availability updates through Supabase Realtime
- Atomic seat reservation RPC to prevent double booking
- Multi-passenger booking form
- PNR confirmation page with booking details
- My Bookings page with confirmed, rescheduled, and cancelled statuses
- Same-route rescheduling with fare difference calculation
- Atomic cancellation RPC that frees the seat
- DB-level cancellation block within 2 hours of departure
- Offline-readable cached bookings
- Install prompt and PWA manifest/icons

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create `.env.local` from the example file:

```bash
cp .env.example .env.local
```

Fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
DATABASE_URL=postgresql://postgres:your_password@db.your_project_ref.supabase.co:5432/postgres
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Only the `NEXT_PUBLIC_*` values are exposed to the browser. The service role key is reserved for server-side usage and should never be committed.

### 3. Apply Supabase Migrations

Run the SQL files in this order from the Supabase SQL editor:

```text
supabase/migrations/001_init_schema.sql
supabase/migrations/002_rpc_functions.sql
supabase/migrations/003_seed_data.sql
```

The migrations create:

- `flights`
- `seats`
- `bookings`
- `passengers`
- `reschedules`
- RLS policies
- RPC functions
- cancellation trigger
- Realtime publication for `seats`
- 8 seeded flights across 4 routes with seat maps

### 4. Run Locally

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 5. Verify Before Submission

```bash
npm run type-check
npm run lint
npm run build
```

Current verification status:

- TypeScript check passes
- ESLint passes
- Production build passes

## Demo Account

The seed script attempts to create a demo user:

```text
Email: test@example.com
Password: Test@123456
```

If Supabase Auth blocks direct seeded users in a hosted project, create the same test user manually from Supabase Auth or use the signup screen.

## Architecture Decisions

### Server Components for Data Fetching

The flight results, seat selection, and bookings pages use Server Components for initial Supabase reads:

- `app/search/results/page.tsx`
- `app/search/flights/[id]/seats/page.tsx`
- `app/bookings/page.tsx`

Interactive behavior is split into client components:

- `ResultsClient.tsx`
- `SeatSelectionClient.tsx`
- `BookingsClient.tsx`

This keeps the first data load server-side while still allowing Zustand, Realtime subscriptions, modals, and optimistic UI on the client.

### Supabase Security Model

RLS is enabled on all required tables. Public flight and seat reads are allowed because users need to search inventory before booking. User-owned records are protected through policies on `bookings`, `passengers`, and `reschedules`.

The main booking operations are handled through RPC functions:

- `lock_seat_and_create_booking(p_flight_id, p_seat_id, p_passengers)`
- `cancel_booking_with_check(p_booking_id)`
- `reschedule_booking(p_booking_id, p_new_flight_id, p_new_seat_id)`

The RPC functions derive the current user from `auth.uid()` instead of trusting a user ID from the browser. They also validate seat-flight relationships, calculate prices in the database, and use row locks for seat availability checks.

### Seat Reservation and Race Conditions

Seat booking uses `SELECT ... FOR UPDATE` inside the RPC before inserting a booking. This prevents two concurrent users from successfully reserving the same seat.

Seat availability changes are published through Supabase Realtime, and the seat map subscribes to the `seats` table for live updates.

### Zustand Store Design

`useFlightStore` keeps the in-progress booking flow:

- active search query
- selected flight
- selected seat
- current booking step
- passenger form data
- optimistic seat selection state

It uses `partialize` so sensitive passport numbers are not written to localStorage.

`useUserStore` keeps auth/session state and cached bookings. Only the session token is persisted through Zustand. Bookings used for offline viewing are cached separately in localStorage.

### PWA Strategy

The app uses `next-pwa` with:

- `StaleWhileRevalidate` for Supabase REST reads
- `CacheFirst` for static Next.js assets and images
- `/offline` as the document fallback page
- manifest icons at 192x192 and 512x512
- install prompt banner for supported browsers

The My Bookings page falls back to the last cached booking data if network loading fails.

## Database Notes

The schema includes:

- price constraints
- departure-before-arrival constraint
- unique flight numbers
- unique seats per flight
- generated 6-character PNR codes
- DB trigger that rejects cancellations within 2 hours of departure

Rescheduling is limited to alternative flights on the same route. If the new flight is more expensive, the fee is calculated from the fare difference multiplied by passenger count.

## Deployment from Terminal

Install and login to Vercel CLI:

```bash
npm install -g vercel
vercel login
```

Create/link the project:

```bash
vercel
```

Add production environment variables:

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add NEXT_PUBLIC_APP_URL production
```

Deploy:

```bash
vercel --prod
```

After receiving the production URL, update `NEXT_PUBLIC_APP_URL` to that URL and deploy once more.

## Trade-offs and Incomplete Items

- Payment is simulated. The app calculates fares and fees but does not integrate a real payment provider.
- A single selected seat represents the booking. Multiple passengers are stored, but group seat assignment is not implemented as multiple seat selections.
- The seed user insert can be environment-dependent on hosted Supabase projects. Manual user creation may be needed.
- PWA support is implemented, but the final Lighthouse PWA score depends on the deployed environment and should be captured after Vercel deployment.
- Email confirmations, boarding passes, and airline check-in workflows are outside the scope of this assignment.

## Useful Commands

```bash
npm run dev
npm run type-check
npm run lint
npm run build
npm run start
```

## Submission Checklist

- Supabase migrations are included in `supabase/migrations`
- `.env.example` lists required variables
- README includes setup and architecture notes
- TypeScript, lint, and production build pass
- Vercel production URL should be added before submission
- Lighthouse PWA screenshot should be added after deployment if claiming the bonus score

