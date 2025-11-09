#!/bin/bash

# YouTube to Social Media Automation - Setup Script

echo "🚀 Setting up YouTube to Social Media Automation System..."

# Check if .env.local exists, if not create from .env.example
if [ ! -f .env.local ]; then
    echo "📋 Creating .env.local from .env.example..."
    cp .env.example .env.local
    echo "✅ Created .env.local"
else
    echo "✅ .env.local already exists"
fi

# Check if PostgreSQL is running
echo "🔍 Checking PostgreSQL connection..."
if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "✅ PostgreSQL is running"
else
    echo "⚠️  PostgreSQL is not running on localhost:5432"
    echo "💡 To start PostgreSQL with Docker:"
    echo "   docker run -d --name postgres -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:15-alpine"
fi

# Check if Redis is running
echo "🔍 Checking Redis connection..."
if redis-cli ping >/dev/null 2>&1; then
    echo "✅ Redis is running"
else
    echo "⚠️  Redis is not running on localhost:6379"
    echo "💡 To start Redis with Docker:"
    echo "   docker run -d --name redis -p 6379:6379 redis:7-alpine"
fi

# Generate Prisma client
echo "📦 Generating Prisma client..."
npm run db:generate

# Install dependencies
echo "📥 Installing dependencies..."
npm install

# Build the application
echo "🏗️  Building the application..."
npm run build

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Edit .env.local with your actual configuration"
echo "2. Start PostgreSQL and Redis (see above if needed)"
echo "3. Run: npm run db:push"
echo "4. Start development: npm run dev"
echo "5. Start worker: npm run worker"
echo ""
echo "🔗 Useful commands:"
echo "npm run cli -- help          # CLI help"
echo "npm run test                 # Run tests"
echo "docker-compose up -d         # Start with Docker"