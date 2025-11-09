# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
```bash
npm run dev              # Start Next.js dev server (port 3000)
npm run worker           # Start background worker for queue processing
npm run build            # Build for production
npm start                # Start production server
npm run lint             # Run ESLint
```

### Database
```bash
npm run db:generate      # Generate Prisma client (run after schema changes)
npm run db:migrate       # Run migrations (for repeatable solutions)
npm run db:push          # Push schema to database (development only)
npm run db:studio        # Open Prisma Studio UI
```
**IMPORTANT**: Never apply migrations directly. Always use `npm run db:generate` and `npm run db:migrate` for repeatable solutions.

### Testing
```bash
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm test -- --testPathPattern=youtube    # Run specific test file/pattern
npm test -- --coverage   # Generate coverage report (70% minimum threshold)
```

### CLI
```bash
npm run cli -- help                      # Show CLI help
npm run cli -- process-video <url>       # Process YouTube video
npm run cli -- list-videos               # List processed videos
npm run cli -- list-posts --platform twitter --status draft
npm run cli -- publish-post <post-id>    # Publish immediately
npm run cli -- queue-status              # Check queue status
npm run cli -- export-posts --format json --output posts.json
```

### Docker
```bash
npm run docker:build     # Build Docker images
npm run docker:up        # Start all services with Docker Compose
npm run docker:down      # Stop all services
```

## Architecture Overview

This is a Next.js 14 (App Router) application that automates extracting YouTube transcripts, generating social media content with AI, and publishing to multiple platforms with scheduling.

### Tech Stack
- **Framework**: Next.js 14 with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: BullMQ with Redis
- **Auth**: NextAuth.js for OAuth
- **AI**: OpenAI GPT-4 (with optional local model fallback)
- **Testing**: Jest with jsdom

### Core Workflow
1. **Input**: YouTube URL → Extract transcript (with Whisper fallback)
2. **AI**: Generate platform-specific content with tone variations
3. **Queue**: Schedule posts via BullMQ/Redis
4. **Publish**: OAuth-authenticated publishing to Twitter, LinkedIn, Instagram, Facebook
5. **Monitor**: Track status, retry failures, clean up jobs

### Critical Components

#### Queue System (BullMQ + Redis)
- `src/lib/queue/manager.ts` - Main queue operations (schedule, cancel, retry, cleanup)
- `src/lib/queue/queue-manager.ts` - Queue manager class
- `src/lib/queue/redis.ts` - Redis connection
- `src/worker.ts` - Background worker process (must run separately)
- **Retry logic**: 3 attempts with exponential backoff (2s base delay)
- **Job lifecycle**: Completed jobs cleaned after 24 hours, failed after 7 days

#### Database Models (Prisma)
- **User** → has many **SocialAccount**, **Video**, **Post**
- **Video** → YouTube metadata + transcript
- **Post** → Content for specific platform with tone, status, scheduling
- **Schedule** → Scheduling info with retry tracking
- Documents are scoped by user (not by project_uuid)

#### OAuth & Publishing
- `src/lib/social/publisher.ts` - Core publishing logic
- `src/lib/auth/nextauth.ts` - NextAuth configuration
- Tokens encrypted at rest (AES-256)
- Platform-specific limits enforced (Twitter: 280 chars, LinkedIn: 3000, etc.)

#### AI Content Generation
- `src/lib/ai/summarizer.ts` - OpenAI integration
- Platform-specific prompt templates
- Tone variations: PROFESSIONAL, EDUCATIONAL, CASUAL, INSPIRATIONAL, NEUTRAL

### Path Aliases
```typescript
@/*             → ./src/*
@/lib/*         → ./src/lib/*
@/components/*  → ./src/components/*
@/types/*       → ./src/types/*
@/utils/*       → ./src/utils/*
```

### Environment Configuration
- Copy `.env.example` to `.env.local` for development
- **NEVER expose `.env` keys to GitHub** (already in .gitignore)
- Application uses port 1881 (not 3000) to avoid conflicts with Grafana
- Database uses port 5433 (not 5432) to avoid conflicts
- Redis uses port 6380 (not 6379) to avoid conflicts
- Required: DATABASE_URL, NEXTAUTH_SECRET, OPENAI_API_KEY, REDIS_URL
- Optional: Social OAuth credentials, WHISPER_API_KEY, OLLAMA_BASE_URL

## Development Workflow

### Initial Setup
```bash
npm install
cp .env.example .env.local
# Edit .env.local with your credentials
npm run docker:up postgres redis    # Start just DB and Redis
npm run db:generate
npm run db:migrate
```

### Running Locally
You need **two terminals**:
```bash
# Terminal 1: Web app
npm run dev

# Terminal 2: Worker (critical for queue processing)
npm run worker
```

### Making Database Changes
1. Edit `prisma/schema.prisma`
2. Run `npm run db:generate`
3. Run `npm run db:migrate` (creates migration files)
4. Never use `npm run db:push` for production

### Worker Process
- The worker **must** be running for scheduled posts to publish
- Handles graceful shutdown (SIGTERM, SIGINT)
- Monitors queue health and processes jobs
- Uses `src/lib/queue/queue-manager.ts` for initialization

### API Routes Structure
```
/api/auth/[...nextauth]/route.ts  - NextAuth endpoints
/api/videos/route.ts              - Video CRUD operations
/api/posts/route.ts               - Post CRUD operations
/api/posts/:id/publish/route.ts   - Immediate publishing
/api/queue/status/route.ts        - Queue health monitoring
```

### Testing Strategy
- Unit tests in `src/**/__tests__/`
- 70% coverage threshold (branches, functions, lines, statements)
- Mock external services (YouTube, OpenAI, social APIs)
- Use `jest.setup.js` for test configuration

## Common Patterns

### Error Handling
- Use `src/lib/utils/logger.ts` for structured logging (Winston)
- Queue jobs automatically retry 3 times with exponential backoff
- Validate social credentials before publishing
- Update schedule status on failures

### Security
- OAuth tokens encrypted at rest (AES-256 via `src/lib/utils/crypto.ts`)
- Input validation using Zod
- Rate limiting per platform
- CORS configured for API routes
- Never commit secrets (`.env` in `.gitignore`)

### Performance
- Database connection pooling via Prisma
- Redis caching for frequently accessed data
- Background job processing for heavy operations
- Indexed fields: userId, platform, status, scheduledTime

## Key Files Reference

- `prisma/schema.prisma` - Database schema with all models and enums
- `src/worker.ts` - Background worker entry point
- `src/lib/queue/manager.ts` - Queue operations (schedule, cancel, retry, status)
- `src/lib/social/publisher.ts` - Social media publishing logic
- `src/lib/ai/summarizer.ts` - AI content generation
- `src/lib/youtube/transcript.ts` - YouTube transcript extraction
- `src/lib/auth/nextauth.ts` - OAuth configuration
- `src/lib/database/client.ts` - Prisma client setup
- `src/lib/utils/logger.ts` - Logging utilities
- `docker-compose.yml` - Docker services (postgres on 5433, redis on 6380)

## Important Constraints

1. **Database scope**: Documents are scoped by user, not by project_uuid
2. **Migrations**: Always use `npm run db:generate` and `npm run db:migrate` for repeatability
3. **Security**: Never expose `.env` keys to GitHub
4. **Worker**: Background worker must run separately for queue processing
5. **Ports**: App on 1881 (Grafana uses 3000), PostgreSQL on 5433, Redis on 6380 (non-standard to avoid conflicts)
6. **Testing**: 70% minimum coverage threshold enforced
7. **OAuth**: Tokens must be encrypted before storage
