# 🚀 Quick Start Guide - YouTube to Social Media Automation

## Immediate Setup (2 minutes)

### 1. Environment Setup
```bash
# Copy environment file
cp .env.example .env.local

# Edit .env.local with your configuration
# For local development, you can use:
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/youtube_social_automation"
REDIS_URL="redis://localhost:6380"
```

### 2. Start Services with Docker (Recommended)
```bash
# Start PostgreSQL and Redis on non-conflicting ports
docker-compose up -d postgres redis

# Wait 10 seconds for services to start
sleep 10

# Setup database
npm run db:push
```

### 3. Alternative: Manual Service Setup
```bash
# Start PostgreSQL on port 5433
docker run -d --name youtube-postgres -p 5433:5432 \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=youtube_social_automation \
  postgres:15-alpine

# Start Redis on port 6380
docker run -d --name youtube-redis -p 6380:6379 redis:7-alpine

# Setup database
npm run db:push
```

### 4. Run the Application
```bash
# Terminal 1: Web application
npm run dev

# Terminal 2: Background worker
npm run worker

# Terminal 3: CLI (optional)
npm run cli -- help
```

## 🎯 First Test

```bash
# Process your first YouTube video
npm run cli process-video "https://www.youtube.com/watch?v=dQw4w9WgXcQ" --platforms twitter linkedin --tone professional
```

## 🔧 Troubleshooting

### Database Connection Issues
```bash
# Check if PostgreSQL is running on port 5433
docker ps | grep postgres

# Check database connection
docker exec -it youtube-postgres psql -U postgres -d youtube_social_automation -c "\l"
```

### Redis Connection Issues
```bash
# Check if Redis is running on port 6380
docker ps | grep redis

# Test Redis connection
docker exec -it youtube-redis redis-cli ping
```

### Port Configuration
The system uses these non-conflicting ports:
- **PostgreSQL**: 5433 (instead of 5432)
- **Redis**: 6380 (instead of 6379)
- **Web App**: 3000

### Environment Variables
```bash
# Verify .env.local exists
ls -la .env.local

# Check DATABASE_URL format
echo $DATABASE_URL
```

## 📋 Complete Setup Script
```bash
# One-command setup
./scripts/setup.sh
```

## 🌐 Access Points
- **Web Dashboard**: http://localhost:1881
- **API Documentation**: http://localhost:1881/api/docs
- **Prisma Studio**: http://localhost:5555 (after: npm run db:studio)