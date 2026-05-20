# Flight Booking Web Application - PWA

A modern, fully responsive Progressive Web App (PWA) for searching, booking, and managing flight reservations. Built with Next.js 14, Supabase, and Zustand.

## 🚀 Features

- **Flight Search & Booking**: Search flights by origin, destination, date, and passenger count
- **Interactive Seat Selection**: Visual aircraft seat map with real-time availability updates via Supabase Realtime
- **Passenger Management**: Collect and manage passenger details with secure passport storage
- **Booking Management**: View, reschedule, and cancel bookings with PNR codes
- **Progressive Web App**: Installable app with offline support and push notifications
- **Responsive Design**: Optimized for mobile, tablet, and desktop devices
- **Secure Authentication**: Supabase Auth integration with session management
- **Real-time Updates**: Live seat availability using Supabase Realtime subscriptions

## 📋 Tech Stack

- **Frontend**: Next.js 14+ (App Router), React 18, TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **State Management**: Zustand with persist middleware
- **Styling**: Tailwind CSS
- **PWA**: next-pwa with Workbox
- **UI Icons**: Lucide React

## 🛠 Local Setup

### Prerequisites

- Node.js 18+ and npm/yarn
- Supabase project (free tier available at https://supabase.com)

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd Flight_Booking
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Configure Supabase

#### Create a Supabase Project
1. Go to https://supabase.com and sign up
2. Create a new project
3. Go to Project Settings → API Keys
4. Copy your `Project URL` and `anon public key`

#### Set Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Run Database Migrations

1. In your Supabase project, go to SQL Editor
2. Create a new query and run the SQL from:
   - `supabase/migrations/001_init_schema.sql`
   - `supabase/migrations/002_rpc_functions.sql`
   - `supabase/migrations/003_seed_data.sql`

Or use the Supabase CLI:
```bash
npm install -g supabase
supabase link --project-ref your_project_ref
supabase db push
```

### 4. Run Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📱 Demo Credentials

After running the seed script, use these credentials to test:

- **Email**: test@example.com
- **Password**: Test@123456

## 🏗 Project Structure

```
Flight_Booking/
├── app/
│   ├── layout.tsx                 # Root layout with providers
│   ├── layout.client.tsx          # Client-side layout wrapper
│   ├── page.tsx                   # Home/Search page
│   ├── globals.css                # Global styles
│   ├── auth/
│   │   ├── login/page.tsx         # Login page
│   │   └── signup/page.tsx        # Signup page
│   ├── search/
│   │   ├── results/page.tsx       # Flight results page
│   │   └── flights/[id]/
│   │       ├── seats/page.tsx     # Seat selection page
│   │       ├── passengers/page.tsx # Passenger details page
│   │       └── confirmation/page.tsx # Booking confirmation
│   └── bookings/page.tsx          # My Bookings page
├── components/
│   ├── layout/
│   │   └── Navigation.tsx         # Navigation bar
│   ├── common/
│   │   └── Toast.tsx              # Toast notifications
│   └── pwa/
│       └── InstallPrompt.tsx      # PWA install banner
├── lib/
│   └── supabase/
│       ├── client.ts              # Client-side Supabase
│       └── server.ts              # Server-side Supabase
├── store/
│   ├── flightStore.ts             # Flight/booking state
│   └── userStore.ts               # User/auth state
├── types/
│   └── index.ts                   # TypeScript types
├── public/
│   ├── manifest.json              # PWA manifest
│   ├── icon-192x192.png           # PWA icon
│   └── icon-512x512.png           # PWA icon
├── supabase/
│   └── migrations/
│       ├── 001_init_schema.sql    # Database schema
│       ├── 002_rpc_functions.sql  # RPC functions
│       └── 003_seed_data.sql      # Seed data
├── tsconfig.json                  # TypeScript config
├── tailwind.config.js             # Tailwind CSS config
├── next.config.js                 # Next.js config with PWA
├── .env.example                   # Environment variables template
└── README.md                       # This file
```

## 🗄 Database Schema

### Tables

- **flights**: Flight information (flight_no, origin, destination, times, price, status)
- **seats**: Aircraft seats with availability and pricing
- **bookings**: User bookings with PNR codes and total price
- **passengers**: Passenger details linked to bookings
- **reschedules**: Rescheduling history

### Key Features

- **Row Level Security (RLS)**: Users can only access their own bookings
- **RPC Functions**:
  - `lock_seat_and_create_booking()`: Atomic seat locking and booking creation
  - `cancel_booking_with_check()`: Cancellation with 2-hour rule enforcement
  - `reschedule_booking()`: Flight rescheduling with fare calculations
- **Realtime Subscriptions**: Live seat availability updates
- **Constraints**: Price validation, departure time checks, cancellation rules

## 🧠 Zustand Store Structure

### `useFlightStore`
- **Persisted**: Search query, booking step, passenger form data
- **Non-persisted**: Seat selections, optimistic updates
- Excludes sensitive data (passport numbers) from localStorage

```typescript
{
  searchQuery: SearchQuery | null,
  selectedFlight: Flight | null,
  selectedSeat: Seat | null,
  currentBookingStep: 'search' | 'results' | 'seatSelection' | 'passengerDetails' | 'confirmation',
  passengerFormData: Record<string, unknown>,
  optimisticSeats: Set<string>,
  // ... actions
}
```

### `useUserStore`
- **Persisted**: Session token, cached bookings
- **Non-persisted**: User info, loading state
- Handles auth state and booking cache

```typescript
{
  user: AuthUser | null,
  isAuthenticated: boolean,
  cachedBookings: BookingDetails[],
  sessionToken: string | null,
  // ... actions
}
```

## 🔐 Security

- ✅ No secrets exposed in frontend code
- ✅ Supabase RLS policies enforce user isolation
- ✅ Service role key used only on server
- ✅ Passport numbers stored securely in Supabase
- ✅ Passenger data excluded from Zustand persist
- ✅ Environment variables in `.env.local` (not committed)

## 📲 PWA Configuration

### Installability

- ✅ Valid manifest.json with icons (192x192, 512x512)
- ✅ Maskable icons for home screen
- ✅ Web app capable meta tags
- ✅ Install prompt banner for mobile

### Caching Strategy

- **Network First** (API): Supabase API calls
- **Cache First** (Assets): Static files, images
- **Stale While Revalidate** (Flight data): Cached results

### Offline Support

- ✅ My Bookings readable offline using cached data
- ✅ Offline fallback page
- ✅ Service worker with workbox

### Lighthouse Audit

Run PWA audit:
```bash
npm run build
npm run start
# Open Chrome DevTools → Lighthouse → PWA audit
```

Target: **≥ 90 score**

## 🚀 Deployment to Vercel

### 1. Create Vercel Account

Go to https://vercel.com and sign up

### 2. Connect Repository

```bash
npm install -g vercel
vercel
```

Or connect directly via GitHub:
1. Go to Vercel Dashboard
2. New Project → Import Git Repository
3. Select your repository

### 3. Configure Environment Variables

In Vercel Project Settings → Environment Variables, add:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### 4. Deploy

```bash
vercel --prod
```

Your app will be available at: `https://your-app.vercel.app`

## 📊 Key Features Implementation

### ✅ Flight Search & Booking
- Origin/destination selection with 4 demo routes
- Date picker with validation
- Passenger count selector
- Class selection (economy, business, first)

### ✅ Seat Selection
- Visual seat map with row/column layout
- Real-time updates via Supabase Realtime
- Class-based pricing and visual separation
- Optimistic seat selection

### ✅ Passenger Management
- Full name, passport, nationality, DOB collection
- Passenger data linked to bookings
- Secure passport storage

### ✅ Booking Management
- PNR code generation (6-character alphanumeric)
- Reschedule with fare calculation
- Cancel with 2-hour enforcement
- Booking history and status tracking

### ✅ Responsive Design
- Mobile-first design
- Touch-friendly seat map with horizontal scrolling
- Responsive grid layouts
- Adaptive font sizes

### ✅ PWA Features
- Installable on all platforms
- Offline reading of cached bookings
- Push notification ready
- Fast load times with Workbox caching

## 🐛 Troubleshooting

### Database Migrations Failed
- Check Supabase SQL syntax
- Ensure RLS is enabled on all tables
- Verify foreign key relationships

### Authentication Issues
- Clear localStorage and cookies
- Check email confirmation status in Supabase Auth
- Verify NEXT_PUBLIC_SUPABASE_URL and key

### Seat Map Not Updating
- Check Supabase Realtime is enabled
- Verify Realtime permissions in RLS
- Check browser console for subscription errors

### Build Errors
- Delete `.next` folder: `rm -rf .next`
- Clear cache: `npm cache clean --force`
- Reinstall: `rm -rf node_modules && npm install`

## 📝 API & RPC Functions

### lock_seat_and_create_booking
```sql
SELECT lock_seat_and_create_booking(
  p_user_id, p_flight_id, p_seat_id,
  p_total_price, p_passenger_name, p_passport_no,
  p_nationality, p_dob
)
```

Returns: `{ success: boolean, booking_id: UUID, pnr_code: string, error?: string }`

### cancel_booking_with_check
```sql
SELECT cancel_booking_with_check(p_booking_id, p_user_id)
```

Returns: `{ success: boolean, error?: string }`

### reschedule_booking
```sql
SELECT reschedule_booking(
  p_booking_id, p_user_id, p_new_flight_id, p_new_seat_id
)
```

Returns: `{ success: boolean, fee_charged: number, new_total_price: number, error?: string }`

## 🎯 Evaluation Criteria Checklist

- ✅ Database schema with proper constraints
- ✅ RLS policies enforcing user isolation
- ✅ RPC functions with atomic operations
- ✅ Seat-locking prevents double-booking
- ✅ 2-hour cancellation rule enforced at DB level
- ✅ Interactive seat map with Realtime updates
- ✅ Zustand store with proper persist middleware
- ✅ Sensitive data (passport) excluded from localStorage
- ✅ TypeScript throughout with no `any` types
- ✅ Responsive mobile/tablet/desktop design
- ✅ Clean component architecture
- ✅ Meaningful Git commit history
- ✅ PWA manifest with valid icons
- ✅ Offline support for bookings page
- ✅ Seed data with 8 flights and full seat maps
- ✅ Test user credentials provided

## 📄 Submission

For submission, include:

1. GitHub repository link (public)
2. `.env.example` with all required variables
3. `supabase/migrations/` folder with SQL files
4. `README.md` with setup instructions
5. Vercel deployment URL
6. Lighthouse PWA screenshot
7. Test user credentials (in README)

## 📜 License

This project is created for educational purposes as part of an internship assignment.

## 🤝 Support

For issues or questions, please refer to:
- Supabase Docs: https://supabase.com/docs
- Next.js Docs: https://nextjs.org/docs
- Zustand Docs: https://github.com/pmndrs/zustand
- Tailwind CSS: https://tailwindcss.com/docs
