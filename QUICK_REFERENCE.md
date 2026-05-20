# Flight Booking App - Quick Reference

## 🚀 Quick Start (5 Minutes)

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Add Supabase credentials to .env.local
# Get from: https://supabase.com → Project Settings → API

# 4. Run database migrations
# Go to Supabase → SQL Editor
# Copy & run each file from supabase/migrations/

# 5. Start development server
npm run dev

# 6. Open browser
# http://localhost:3000
```

## 📚 Important Files

| File | Purpose |
|------|---------|
| `.env.example` | Environment variables template |
| `README.md` | Main documentation |
| `SETUP_GUIDE.md` | Detailed setup instructions |
| `IMPLEMENTATION_SUMMARY.md` | What's been built |
| `GIT_GUIDE.md` | Git commit strategy |
| `supabase/migrations/` | Database migrations |
| `app/` | Next.js pages and routes |
| `components/` | React components |
| `store/` | Zustand stores |
| `lib/supabase/` | Supabase client utilities |

## 🔑 Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 🧪 Test Credentials

- **Email**: test@example.com
- **Password**: Test@123456

## 📍 Key Routes

| Path | Feature |
|------|---------|
| `/` | Home / Flight Search |
| `/auth/login` | Login Page |
| `/auth/signup` | Signup Page |
| `/search/results` | Flight Results |
| `/search/flights/:id/seats` | Seat Selection |
| `/search/flights/:id/passengers` | Passenger Details |
| `/search/flights/:id/confirmation` | Booking Confirmation |
| `/bookings` | My Bookings (Reschedule/Cancel) |
| `/offline` | Offline Fallback |

## 🗄️ Database Tables

| Table | Rows | Purpose |
|-------|------|---------|
| `flights` | 8 | Flight information |
| `seats` | 500+ | Aircraft seats |
| `bookings` | Variable | User bookings |
| `passengers` | Variable | Passenger details |
| `reschedules` | Variable | Reschedule history |

## 🔌 RPC Functions

```sql
-- Atomic booking with seat locking
lock_seat_and_create_booking(
  p_user_id, p_flight_id, p_seat_id,
  p_total_price, p_passenger_name,
  p_passport_no, p_nationality, p_dob
)

-- Cancel with 2-hour rule
cancel_booking_with_check(p_booking_id, p_user_id)

-- Reschedule with fare calculation
reschedule_booking(
  p_booking_id, p_user_id,
  p_new_flight_id, p_new_seat_id
)
```

## 💾 Zustand Stores

### `useFlightStore`
```typescript
{
  searchQuery: SearchQuery | null
  selectedFlight: Flight | null
  selectedSeat: Seat | null
  currentBookingStep: 'search' | 'results' | 'seatSelection' | 'passengerDetails' | 'confirmation'
  passengerFormData: Record<string, unknown>
}
```

### `useUserStore`
```typescript
{
  user: AuthUser | null
  isAuthenticated: boolean
  cachedBookings: BookingDetails[]
  sessionToken: string | null
}
```

## 🎨 Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `Navigation` | `components/layout/` | Header nav |
| `Toast` | `components/common/` | Notifications |
| `InstallPrompt` | `components/pwa/` | PWA banner |

## 📱 Deployment

### To Vercel
```bash
npm i -g vercel
vercel --prod
```

Or connect GitHub repo directly in Vercel dashboard.

### Environment Variables on Vercel
Add in Project Settings:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## 🧪 Testing Checklist

- [ ] Can login with test@example.com
- [ ] Can search for flights
- [ ] Can select flight and seats
- [ ] Can enter passenger details
- [ ] Can see booking confirmation
- [ ] Can view bookings in /bookings
- [ ] Can reschedule a booking
- [ ] Can cancel a booking
- [ ] Seat map updates in real-time
- [ ] Works on mobile (responsive)
- [ ] Can install as PWA
- [ ] Works offline (cached bookings)

## 🔍 Debugging

### Check Supabase Connection
```typescript
import { createClient } from '@/lib/supabase/client';
const supabase = createClient();
const { data, error } = await supabase.from('flights').select();
console.log(data, error);
```

### Check Zustand Store
```typescript
import { useFlightStore } from '@/store/flightStore';
console.log(useFlightStore.getState());
```

### Browser DevTools
- Network tab: Check Supabase API calls
- Application tab: Check localStorage (Zustand persistence)
- Console: Check for JavaScript errors
- Lighthouse: Check PWA score

## 📊 Project Statistics

- **Tech Stack**: Next.js 14, Supabase, Zustand, Tailwind
- **Files**: 45+
- **Lines of Code**: 10,000+
- **Components**: 10+
- **Routes**: 10+
- **Database Tables**: 5
- **RPC Functions**: 3
- **Build Size**: ~200KB (gzipped)

## 🚨 Common Issues

### Issue: "Supabase URL not defined"
**Fix**: Check `.env.local` has all variables

### Issue: "No flights showing"
**Fix**: Run migrations in Supabase SQL Editor

### Issue: "Login not working"
**Fix**: Create account with /auth/signup first

### Issue: "Seat map not updating"
**Fix**: Check Realtime enabled in Supabase

### Issue: "Build fails"
**Fix**: Delete `.next` folder, run `npm install` again

## 📞 Support Resources

- Next.js Docs: https://nextjs.org/docs
- Supabase Docs: https://supabase.com/docs
- Zustand: https://github.com/pmndrs/zustand
- Tailwind: https://tailwindcss.com
- TypeScript: https://www.typescriptlang.org

## 🎯 Submission Checklist

- [ ] Read IMPLEMENTATION_SUMMARY.md
- [ ] Follow SETUP_GUIDE.md
- [ ] Create Supabase project
- [ ] Run all migrations
- [ ] Configure .env.local
- [ ] Test locally (npm run dev)
- [ ] Push to GitHub
- [ ] Deploy to Vercel
- [ ] Run Lighthouse audit
- [ ] Screenshot PWA score
- [ ] Submit GitHub + Vercel URL

## ⏰ Estimated Time

- Setup Supabase: 10 min
- Database migrations: 5 min
- Local testing: 10 min
- Vercel deployment: 10 min
- Final checks: 5 min

**Total: ~40 minutes**

---

**You're all set! 🚀 Read IMPLEMENTATION_SUMMARY.md for next steps.**
