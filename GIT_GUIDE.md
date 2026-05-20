# Flight Booking App - Git Setup & Commit Guide

## Initialize Git Repository

```bash
# Initialize git
git init

# Add remote (replace with your GitHub repo URL)
git remote add origin https://github.com/YOUR_USERNAME/Flight_Booking.git

# Configure git user (do this once)
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

## Recommended Commit Strategy

Make meaningful commits as you develop. Here's a suggested commit history:

### Initial Setup
```bash
git add .
git commit -m "feat: Initial project setup with Next.js, TypeScript, and Tailwind CSS"
```

### Database & Backend
```bash
git add supabase/migrations/
git commit -m "feat: Add Supabase database schema and RLS policies

- Create flights, seats, bookings, passengers, reschedules tables
- Implement Row Level Security policies
- Add indexes for performance optimization
- Include proper constraints and validation"

git add supabase/migrations/002_rpc_functions.sql
git commit -m "feat: Add database RPC functions for atomic operations

- Implement lock_seat_and_create_booking for seat reservation
- Add cancel_booking_with_check with 2-hour rule enforcement
- Implement reschedule_booking with automatic fee calculation"

git add supabase/migrations/003_seed_data.sql
git commit -m "feat: Add seed data with sample flights and test user

- Create 8 flights across 4 routes (NYC-LAX, NYC-LHR, LAX-NRT, LHR-CDG)
- Generate full seat maps with economy, business, first class
- Create test user account for development"
```

### State Management
```bash
git add store/
git commit -m "feat: Implement Zustand stores with persist middleware

- Create useFlightStore for booking journey state
- Create useUserStore for authentication and cached bookings
- Use partialize to exclude sensitive passenger data
- Enable offline support with localStorage persistence"
```

### Authentication
```bash
git add app/auth/
git commit -m "feat: Implement Supabase authentication

- Add login page with email/password validation
- Add signup page with password strength requirements
- Integrate session management and auth state
- Add protected routes with auth guards"
```

### Flight Search & Results
```bash
git add app/page.tsx app/search/results/
git commit -m "feat: Implement flight search and results pages

- Create home page with flight search form
- Add origin/destination selection with 4 popular routes
- Implement results page with Supabase queries
- Display flights with price, duration, and aircraft info
- Add ability to edit search and retry"
```

### Seat Selection
```bash
git add app/search/flights/[id]/seats/
git commit -m "feat: Implement interactive seat selection with Realtime updates

- Create visual seat map with row/column layout
- Implement class-based seating (economy, business, first)
- Add Supabase Realtime subscription for live seat updates
- Support optimistic seat selection for better UX
- Add accessibility features and mobile-friendly layout"
```

### Passenger & Booking
```bash
git add app/search/flights/[id]/passengers/
git commit -m "feat: Implement passenger details and booking creation

- Create passenger details form (name, passport, nationality, DOB)
- Integrate RPC function for atomic booking with seat locking
- Add form validation and error handling
- Display booking summary with pricing breakdown"

git add app/search/flights/[id]/confirmation/
git commit -m "feat: Add booking confirmation page

- Display PNR code prominently
- Show flight and passenger details
- Implement download booking as text file
- Add share functionality for social media
- Provide next steps and important information"
```

### Booking Management
```bash
git add app/bookings/
git commit -m "feat: Implement My Bookings page with reschedule and cancel

- Display all user bookings with status badges
- Implement reschedule functionality with alternative flight selection
- Add cancellation with 2-hour rule enforcement via RPC
- Support filtering by booking status
- Add confirmation modals for destructive actions"
```

### UI Components & Styling
```bash
git add components/ app/globals.css
git commit -m "feat: Implement UI components and responsive design

- Create Navigation component with mobile menu
- Implement Toast notification system
- Add PWA install prompt banner
- Create responsive grid layouts for mobile/tablet/desktop
- Add custom Tailwind utility classes for buttons, cards, badges"
```

### PWA Configuration
```bash
git add public/manifest.json public/sw.js public/*.png
git add next.config.js
git commit -m "feat: Configure PWA with offline support

- Add manifest.json with app metadata and icons
- Configure next-pwa with Workbox caching strategies
- Implement service worker for offline fallback
- Add offline page for unavailable features
- Set up cache strategies: NetworkFirst, CacheFirst, StaleWhileRevalidate"
```

### Documentation
```bash
git add README.md SETUP_GUIDE.md
git commit -m "docs: Add comprehensive README and setup guide

- Document all features and tech stack
- Add local setup instructions
- Include database schema explanation
- Explain Zustand store architecture
- Provide deployment guide for Vercel
- Add troubleshooting section"
```

### Environment Configuration
```bash
git add .env.example .gitignore tsconfig.json
git commit -m "chore: Add environment and build configuration

- Create .env.example template with all required variables
- Configure .gitignore to exclude secrets and build artifacts
- Set up TypeScript with strict mode and path aliases
- Configure ESLint for code quality"
```

## Commit Message Convention

Follow this format for clear commit history:

```
<type>: <subject>

<body>

<footer>
```

### Types
- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, missing semicolons, etc.)
- **refactor**: Code refactoring without feature/fix
- **perf**: Performance improvements
- **test**: Adding or updating tests
- **chore**: Build system, dependencies, tools

### Examples

```bash
# Feature
git commit -m "feat: Add seat selection with Realtime updates

- Implement visual seat map with row/column grid
- Subscribe to Supabase Realtime for live updates
- Add optimistic updates for better UX"

# Bug fix
git commit -m "fix: Prevent double-booking with proper seat locking

- Use Supabase RPC for atomic seat reservation
- Lock seat before creating booking record"

# Documentation
git commit -m "docs: Update README with setup instructions"

# Chore
git commit -m "chore: Update dependencies to latest versions"
```

## Push to GitHub

```bash
# Create repository on GitHub first
# Then:

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Flight Booking PWA application"

# Push to main branch
git branch -M main
git push -u origin main

# For subsequent commits:
git push origin main
```

## View Commit History

```bash
# View detailed history
git log --oneline --graph --all

# View commits for specific file
git log -- path/to/file

# Show specific commit
git show <commit-hash>
```

## Suggested Commit History Summary

This project should have approximately 15-20 meaningful commits:

1. Initial setup ✓
2. Database schema ✓
3. RPC functions ✓
4. Seed data ✓
5. Zustand stores ✓
6. Authentication ✓
7. Home/search page ✓
8. Results page ✓
9. Seat selection ✓
10. Passenger details ✓
11. Confirmation page ✓
12. My bookings ✓
13. Reschedule/cancel ✓
14. UI components ✓
15. PWA setup ✓
16. Documentation ✓
17. Configuration ✓

## Keep History Clean

Before pushing, check your commits:
```bash
# View commits to be pushed
git log --oneline origin/main..HEAD

# Amend last commit if needed
git commit --amend

# Rebase if needed (for cleanup)
git rebase -i origin/main
```

## Create a Release Tag

When submitting, tag your release:

```bash
# Create a tag
git tag -a v1.0.0 -m "Release v1.0.0 - Flight Booking PWA"

# Push tags
git push origin --tags
```

## GitHub Best Practices

1. **Keep commits atomic** - Each commit should do one thing
2. **Write descriptive messages** - Explain why, not just what
3. **Use branches** - Create feature branches before starting work
4. **Make pull requests** - Even for solo projects (good practice)
5. **Review before push** - Double-check changes with `git diff`

```bash
# Example workflow
git checkout -b feature/reschedule-bookings
# ... make changes ...
git add .
git commit -m "feat: Add flight rescheduling functionality"
git push origin feature/reschedule-bookings
# Create PR on GitHub
```

## Important Files to NOT Commit

```gitignore
# Already in .gitignore:
node_modules/
.next/
.env.local
.DS_Store
*.log
```

These are sensitive or generated and should never be committed!

---

**Happy coding! Make meaningful commits! 🎯**
