#!/bin/bash

# Flight Booking App - Quick Setup Script

echo "🚀 Flight Booking App - Quick Setup"
echo "====================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "⚠️  .env.local not found"
    echo ""
    echo "Please create .env.local with your Supabase credentials:"
    echo ""
    echo "1. Go to https://supabase.com"
    echo "2. Create a new project"
    echo "3. Go to Settings → API"
    echo "4. Copy your Project URL and API keys"
    echo "5. Create .env.local with:"
    echo ""
    echo "NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co"
    echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key"
    echo "SUPABASE_SERVICE_ROLE_KEY=your_service_role_key"
    echo "NEXT_PUBLIC_APP_URL=http://localhost:3000"
    echo ""
    echo "Then run: npm run dev"
    exit 0
fi

echo "✅ .env.local found"
echo ""

# Check if we should run migrations
read -p "Have you run the database migrations? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "📋 To run migrations:"
    echo "1. Go to Supabase → SQL Editor"
    echo "2. Copy content from supabase/migrations/001_init_schema.sql"
    echo "3. Run the query"
    echo "4. Repeat for 002_rpc_functions.sql"
    echo "5. Repeat for 003_seed_data.sql"
    echo ""
    echo "After migrations, run: npm run dev"
    exit 0
fi

echo ""
echo "✅ All setup complete!"
echo ""
echo "🎯 Starting development server..."
echo ""
echo "Open http://localhost:3000 in your browser"
echo ""
echo "📝 Test Credentials:"
echo "   Email: test@example.com"
echo "   Password: Test@123456"
echo ""

npm run dev
