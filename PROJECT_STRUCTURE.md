# YouTube to Social Media Automation - Project Structure

## Overview
This document provides a comprehensive overview of the project structure and organization for the YouTube to Social Media Automation system.

## Directory Structure

```
youtube-social-automation/
├── src/                          # Main source code
│   ├── app/                      # Next.js App Router
│   │   ├── api/                  # API routes
│   │   │   ├── auth/            # Authentication endpoints
│   │   │   ├── videos/          # Video processing endpoints
│   │   │   ├── posts/           # Post management endpoints
│   │   │   └── queue/           # Queue management endpoints
│   │   ├── auth/                # Authentication pages
│   │   ├── dashboard/           # Main dashboard
│   │   └── (public)/            # Public pages (landing, about, etc.)
│   ├── lib/                      # Core business logic
│   │   ├── youtube/             # YouTube integration
│   │   │   ├── transcript.ts    # Transcript extraction
│   │   │   └── whisper.ts       # Whisper fallback transcription
│   │   ├── ai/                  # AI integration
│   │   │   ├── summarizer.ts    # Content summarization
│   │   │   └── prompts.ts       # AI prompt templates
│   │   ├── social/              # Social media platforms
│   │   │   ├── publisher.ts     # Content publishing
│   │   │   ├── twitter.ts       # Twitter/X integration
│   │   │   ├── linkedin.ts      # LinkedIn integration
│   │   │   └── instagram.ts     # Instagram integration
│   │   ├── queue/               # Task queue management
│   │   │   ├── redis.ts         # Redis connection
│   │   │   ├── manager.ts       # Queue operations
│   │   │   └── queue-manager.ts # Queue manager class
│   │   ├── auth/                # Authentication
│   │   │   ├── nextauth.ts      # NextAuth configuration
│   │   │   └── providers/       # OAuth providers
│   │   ├── database/            # Database operations
│   │   │   ├── client.ts        # Prisma client
│   │   │   └── operations.ts    # Database helpers
│   │   ├── config/              # Configuration
│   │   │   └── index.ts         # App configuration
│   │   └── utils/               # Utilities
│   │       ├── logger.ts        # Logging system
│   │       ├── crypto.ts        # Encryption utilities
│   │       └── validation.ts    # Input validation
│   ├── components/               # React components
│   │   ├── ui/                   # UI components
│   │   ├── dashboard/            # Dashboard components
│   │   ├── auth/                 # Authentication components
│   │   └── forms/                # Form components
│   ├── hooks/                    # Custom React hooks
│   ├── types/                    # TypeScript definitions
│   └── utils/                    # Utility functions
├── prisma/                       # Database schema
│   └── schema.prisma            # Prisma schema definition
├── docker/                       # Docker configurations
│   ├── Dockerfile.app           # Application container
│   ├── Dockerfile.worker        # Worker container
│   └── nginx.conf               # Nginx configuration
├── examples/                     # Example files
│   └── sample-posts.json        # Sample social media posts
├── tests/                        # Test files
│   └── __tests__/               # Integration tests
├── docs/                         # Documentation
└── scripts/                      # Utility scripts

## Key Files

### Core Application Files
- `src/lib/youtube/transcript.ts` - YouTube transcript extraction
- `src/lib/ai/summarizer.ts` - AI-powered content generation
- `src/lib/social/publisher.ts` - Social media publishing logic
- `src/lib/queue/manager.ts` - Task queue management
- `src/lib/auth/nextauth.ts` - Authentication configuration
- `src/lib/database/client.ts` - Database connection and operations

### Configuration Files
- `prisma/schema.prisma` - Database schema
- `src/lib/config/index.ts` - Application configuration
- `.env.example` - Environment variables template
- `next.config.js` - Next.js configuration
- `tsconfig.json` - TypeScript configuration

### API Routes
- `src/app/api/videos/route.ts` - Video processing endpoints
- `src/app/api/posts/route.ts` - Post management endpoints
- `src/app/api/auth/[...nextauth]/route.ts` - Authentication endpoints
- `src/app/api/queue/status/route.ts` - Queue status endpoint

### CLI and Worker
- `src/cli/index.ts` - Command-line interface
- `src/worker.ts` - Background worker process

### Docker and Deployment
- `docker-compose.yml` - Docker Compose configuration
- `docker/Dockerfile.app` - Application container definition
- `docker/Dockerfile.worker` - Worker container definition

## Module Dependencies

```
youtube-transcript -> transcript.ts -> summarizer.ts -> publisher.ts
     ↓                    ↓              ↓              ↓
   whisper.ts        queue-manager.ts  social APIs   queue-manager.ts
     ↓                    ↓              ↓              ↓
   fallback          database.ts      auth tokens   redis/queue
```

## Data Flow

1. **Video Input** → `transcript.ts` → Clean transcript
2. **Transcript** → `summarizer.ts` → Platform-specific content
3. **Content** → `publisher.ts` → Social media APIs
4. **Scheduling** → `queue-manager.ts` → Redis/BullMQ
5. **Publishing** → Social platforms → Confirmation

## Security Considerations

- OAuth tokens encrypted with AES-256
- API rate limiting implemented
- Input validation and sanitization
- CORS configuration for API routes
- Environment variable validation

## Performance Optimizations

- Database indexing for common queries
- Redis caching for frequently accessed data
- Background job processing with BullMQ
- Connection pooling for database
- CDN-ready for static assets

## Testing Strategy

- Unit tests for individual modules
- Integration tests for API endpoints
- End-to-end tests for complete workflows
- Mock external services (YouTube, OpenAI, Social APIs)
- Coverage reporting and thresholds

## Monitoring and Logging

- Winston logging with structured format
- Error tracking and alerting
- Queue health monitoring
- API quota tracking
- Performance metrics collection

## Deployment Options

1. **Docker Compose** - Local development and testing
2. **Cloud Deployment** - AWS, GCP, Azure with managed services
3. **Vercel** - Serverless deployment for Next.js app
4. **Kubernetes** - Scalable container orchestration

## Extension Points

- **New Platforms**: Add new social media platforms in `src/lib/social/`
- **AI Models**: Integrate different AI models in `src/lib/ai/`
- **Content Formats**: Extend content generation templates
- **Export Formats**: Add new export formats in CLI and API
- **Authentication**: Add new OAuth providers in `src/lib/auth/providers/`

## Development Workflow

1. **Setup**: Install dependencies and configure environment
2. **Database**: Run migrations and seed data
3. **Development**: Start dev server and worker
4. **Testing**: Run unit and integration tests
5. **Building**: Build for production
6. **Deployment**: Deploy using Docker or cloud services

## Troubleshooting Guide

Common issues and solutions:
- Database connection errors
- Redis connection issues
- OAuth authentication problems
- API rate limiting
- Queue processing failures

See `README.md` for detailed troubleshooting instructions.