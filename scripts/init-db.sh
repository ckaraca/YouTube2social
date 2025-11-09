#!/bin/bash

# YouTube to Social Media Automation - Database Initialization Script

echo "🚀 Initializing database for YouTube to Social Media Automation..."

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📋 Creating .env.local..."
    cat > .env.local << 'EOF'
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/youtube_social_automation"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"

# OpenAI
OPENAI_API_KEY="your-openai-api-key-here"

# Social Media OAuth (configure these)
TWITTER_CLIENT_ID="your-twitter-client-id"
TWITTER_CLIENT_SECRET="your-twitter-client-secret"
TWITTER_CALLBACK_URL="http://localhost:3000/api/auth/callback/twitter"

LINKEDIN_CLIENT_ID="your-linkedin-client-id"
LINKEDIN_CLIENT_SECRET="your-linkedin-client-secret"
LINKEDIN_CALLBACK_URL="http://localhost:3000/api/auth/callback/linkedin"

FACEBOOK_CLIENT_ID="your-facebook-client-id"
FACEBOOK_CLIENT_SECRET="your-facebook-client-secret"
FACEBOOK_CALLBACK_URL="http://localhost:3000/api/auth/callback/facebook"

# Redis (for BullMQ)
REDIS_URL="redis://localhost:6380"
REDIS_PASSWORD=""

# Application Settings
NODE_ENV="development"
PORT="3000"

# Optional: Whisper API (fallback transcription)
WHISPER_API_KEY=""

# Optional: Local AI model
OLLAMA_BASE_URL="http://localhost:11434"
EOF
    echo "✅ Created .env.local"
fi

# Check if PostgreSQL is running
echo "🔍 Checking PostgreSQL on port 5433..."
if ! pg_isready -h localhost -p 5433 >/dev/null 2>&1; then
    echo "⚠️  PostgreSQL not found on port 5433"
    echo "💡 Starting PostgreSQL with Docker..."
    docker run -d --name youtube-postgres -p 5433:5432 \
        -e POSTGRES_PASSWORD=postgres \
        -e POSTGRES_DB=youtube_social_automation \
        postgres:15-alpine
    echo "⏳ Waiting for PostgreSQL to start..."
    sleep 10
fi

# Check if Redis is running
echo "🔍 Checking Redis on port 6380..."
if ! redis-cli -p 6380 ping >/dev/null 2>&1; then
    echo "⚠️  Redis not found on port 6380"
    echo "💡 Starting Redis with Docker..."
    docker run -d --name youtube-redis -p 6380:6379 redis:7-alpine
    echo "⏳ Waiting for Redis to start..."
    sleep 5
fi

# Generate Prisma client
echo "📦 Generating Prisma client..."
npm run db:generate

# Push database schema
echo "🗄️  Setting up database schema..."
npm run db:push

# Install dependencies
echo "📥 Installing dependencies..."
npm install

# Build the application
echo "🏗️  Building the application..."
npm run build

echo ""
echo "🎉 Database initialization complete!"
echo ""
echo "📋 Next steps:"
echo "1. Start the web application: npm run dev"
echo "2. Start the background worker: npm run worker"
echo "3. Test with CLI: npm run cli -- help"
echo ""
echo "🔗 Access points:"
echo "   Web Dashboard: http://localhost:3000"
echo "   PostgreSQL: localhost:5433"
echo "   Redis: localhost:6380"