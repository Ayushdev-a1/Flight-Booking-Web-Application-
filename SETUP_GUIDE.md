# Flight Booking App - Setup Guide

## Quick Start (10 minutes)

### Step 1: Install Dependencies
```bash
cd Flight_Booking
npm install
```

### Step 2: Create Supabase Project
1. Go to https://supabase.com
2. Sign up (free tier available)
3. Create a new project
4. Wait for project to initialize (~2 minutes)
5. Go to **Settings → API** and copy:
   - Project URL
   - anon public key
   - service_role key (in "Service role secret")

### Step 3: Configure Environment Variables
```bash
# Create local environment file
cp .env.example .env.local
```

Edit `.env.local` with your Supabase details:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 4: Run Database Migrations

**Option A: Using Supabase Dashboard (Easiest)**

1. In your Supabase project, go to **SQL Editor**
2. Click **New Query**
3. Copy-paste the contents of `supabase/migrations/001_init_schema.sql`
4. Run the query (green play button)
5. Repeat for `002_rpc_functions.sql`
6. Repeat for `003_seed_data.sql`

**Option B: Using Supabase CLI**

```bash
# Install CLI
npm install -g supabase

# Login and link project
supabase login
supabase link --project-ref your_project_ref

# Push migrations
supabase db push
```

### Step 5: Run Development Server
```bash
npm run dev
```

Open http://localhost:3000 in your browser

### Step 6: Test with Demo Credentials
- **Email**: test@example.com
- **Password**: Test@123456

## Detailed Setup Walkthrough

### 1️⃣ Supabase Project Configuration

#### Create a Free Supabase Account
```
1. Visit https://supabase.com/sign-up
2. Sign up with email or GitHub
3. Create new project
   - Name: "flight-booking"
   - Password: (strong password)
   - Region: (select closest to you)
4. Wait 2-3 minutes for setup
```

#### Get Your API Keys
```
In Supabase Dashboard:
1. Navigate to Settings (⚙️) → API
2. Copy "Project URL" - looks like: https://xxxxx.supabase.co
3. Copy "anon public" key
4. Scroll down and reveal "service_role secret" key
5. Save these in .env.local
```

### 2️⃣ Database Schema Setup

#### Migration Files Location
```
supabase/migrations/
├── 001_init_schema.sql      ← Run first
├── 002_rpc_functions.sql    ← Run second
└── 003_seed_data.sql        ← Run third
```

#### Running Migrations via Supabase Dashboard

**Migration 1: Schema**
```sql
-- Go to SQL Editor in Supabase
-- Copy contents of 001_init_schema.sql
-- Click Run (▶️)
-- Wait for success message
```

This creates:
- Tables: flights, seats, bookings, passengers, reschedules
- Enums: flight_status, seat_class, booking_status
- Indexes for performance
- RLS policies for security

**Migration 2: RPC Functions**
```sql
-- Copy contents of 002_rpc_functions.sql
-- Click Run
```

This creates:
- lock_seat_and_create_booking() - Atomic seat booking
- cancel_booking_with_check() - 2-hour rule enforcement
- reschedule_booking() - Fare calculations

**Migration 3: Seed Data**
```sql
-- Copy contents of 003_seed_data.sql
-- Click Run
```

This creates:
- 8 sample flights (NYC-LAX, NYC-LHR, LAX-NRT, LHR-CDG)
- Full seat maps for each flight
- Test user account

#### Verify Migrations

In Supabase Dashboard:
```
1. Go to Table Editor
2. You should see: flights, seats, bookings, passengers, reschedules
3. Click on "flights" → you should see 8 flights
4. Click on "seats" → you should see ~500+ seats (8 flights × ~60 seats each)
```

### 3️⃣ Application Setup

#### Install Dependencies
```bash
cd Flight_Booking
npm install

# This installs:
# - next, react, typescript
# - supabase client and SSR
# - zustand, tailwindcss
# - next-pwa for PWA support
# - lucide-react for icons
```

#### Configure Environment
```bash
# Create local env file
cp .env.example .env.local

# Edit and add your Supabase credentials
# (See .env.example for all required variables)
```

#### Run Development Server
```bash
npm run dev

# You should see:
# ▲ Next.js 14.x.x
# - Local:        http://localhost:3000
# - Environments: .env.local
```

#### Open in Browser
```
Visit: http://localhost:3000
```

### 4️⃣ Testing the Application

#### Login with Test Account
```
Email: test@example.com
Password: Test@123456
```

#### Test Flight Booking Flow
```
1. Home Page → Search Flights
   - From: NYC
   - To: LAX
   - Date: (2 days from now)
   - Passengers: 1
   - Class: Economy
   - Click Search

2. Results Page → Select Flight
   - Click "Select" on any flight
   - Should go to seat selection

3. Seat Selection → Pick Seat
   - Click on any green available seat
   - Seat should turn green
   - Click "Continue to Passenger Details"

4. Passenger Details → Enter Info
   - Full Name: John Doe
   - Passport: AB1234567
   - Nationality: United States
   - DOB: 01/01/1990
   - Click "Continue to Confirmation"

5. Confirmation Page
   - Should show PNR code
   - Should show flight details
   - Should show seat info
   - Should show total price

6. My Bookings → Manage
   - Click "View My Bookings" or go to /bookings
   - Should see your booking
   - Can reschedule (if flight in future)
   - Can cancel (if >2 hours till departure)
```

### 5️⃣ PWA Testing

#### Install as App
```
1. Open http://localhost:3000 on mobile or desktop
2. Look for "Install app" banner
3. Click Install
4. App should be installable from home screen

Or use Chrome:
1. Chrome DevTools (F12)
2. Application → Manifest
3. "Install" button
```

#### Offline Testing
```
1. DevTools → Network → Offline
2. Browse to /bookings
3. Should show cached bookings
4. Most features disabled but data readable

(Note: offline works better in production PWA)
```

#### Lighthouse Audit
```
1. Chrome DevTools (F12)
2. Lighthouse tab
3. Analyze page load
4. Focus on PWA category
5. Target score: ≥ 90
```

## Troubleshooting

### Issue: "Cannot find module '@supabase/supabase-js'"
**Solution:**
```bash
npm install
npm run dev
```

### Issue: "NEXT_PUBLIC_SUPABASE_URL is not defined"
**Solution:**
- Check `.env.local` exists
- Verify all variables copied correctly
- Restart dev server after changing .env

### Issue: "Authentication failed"
**Solution:**
```
1. Verify test@example.com exists in Supabase Auth
2. Check password is Test@123456
3. If not, create new user in Supabase Auth
4. Or use sign-up page to create account
```

### Issue: "No flights appearing in results"
**Solution:**
1. Go to Supabase → Table Editor → flights
2. Verify 8 flights exist
3. Check if date is in future (departure_date)
4. Try different route combo

### Issue: "Seat map not loading"
**Solution:**
1. Check if flight selected correctly
2. Verify seats table has data
3. Check browser console for errors
4. Ensure Realtime subscription working

### Issue: "Build fails with TypeScript errors"
**Solution:**
```bash
# Clear cache and reinstall
rm -rf .next node_modules
npm install
npm run dev
```

## Project Structure Overview

```
Flight_Booking/
├── app/                        # Next.js App Router pages
│   ├── page.tsx               # Home/search page
│   ├── layout.tsx             # Root layout
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── search/
│   │   ├── results/page.tsx
│   │   └── flights/[id]/      # Dynamic route
│   │       ├── seats/page.tsx
│   │       ├── passengers/page.tsx
│   │       └── confirmation/page.tsx
│   └── bookings/page.tsx
│
├── components/                 # Reusable components
│   ├── layout/Navigation.tsx
│   ├── common/Toast.tsx
│   └── pwa/InstallPrompt.tsx
│
├── lib/
│   └── supabase/              # Supabase clients
│       ├── client.ts          # Browser client
│       └── server.ts          # Server client
│
├── store/                      # Zustand stores
│   ├── flightStore.ts
│   └── userStore.ts
│
├── types/index.ts             # TypeScript definitions
│
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.js                  # Service worker
│   └── icon-*.png             # App icons
│
├── supabase/migrations/       # Database migrations
│   ├── 001_init_schema.sql
│   ├── 002_rpc_functions.sql
│   └── 003_seed_data.sql
│
├── .env.example               # Environment template
├── .env.local                 # Local secrets (git-ignored)
├── tsconfig.json              # TypeScript config
├── tailwind.config.js         # Tailwind config
├── next.config.js             # Next.js config
├── README.md                  # Documentation
└── package.json               # Dependencies

```

## Key Concepts

### Row Level Security (RLS)
All bookings, passengers, and reschedules are protected by RLS policies that ensure users can only see/modify their own data.

### RPC Functions
Database functions that perform atomic operations:
- Seat locking prevents double-booking
- Cancellation enforces 2-hour rule
- Rescheduling calculates fees automatically

### Zustand Stores
State management with persistence:
- `flightStore`: Booking journey state
- `userStore`: Auth and cached bookings

### Supabase Realtime
Live updates when other users book seats - seat map refreshes instantly!

### PWA Features
- Installable on mobile/desktop
- Offline access to bookings
- Workbox caching for fast loads

## Next Steps

### For Development
1. Make changes to any file
2. Dev server auto-reloads
3. Open http://localhost:3000

### For Deployment
```bash
# Build for production
npm run build

# Start production server
npm run start

# Then deploy to Vercel, Netlify, etc.
```

### For Vercel Deployment
```bash
# Option 1: Via CLI
npm i -g vercel
vercel --prod

# Option 2: Via GitHub
# Connect repo in Vercel dashboard
# Add env vars
# Auto-deploys on push
```

## Support Resources

- **Next.js**: https://nextjs.org/docs
- **Supabase**: https://supabase.com/docs
- **Zustand**: https://github.com/pmndrs/zustand
- **Tailwind**: https://tailwindcss.com/docs
- **TypeScript**: https://www.typescriptlang.org/docs/

## Common Commands

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # TypeScript check

# Database (if using CLI)
supabase link        # Link to Supabase project
supabase db push     # Push local migrations
supabase db pull     # Pull remote schema

# Deployment
vercel               # Deploy to staging
vercel --prod        # Deploy to production
```

---

**You're all set! 🚀 Happy building!**
