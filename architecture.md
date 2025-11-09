# YouTube to Social Media Automation - System Architecture

## System Overview
A TypeScript-based application that automates the process of extracting YouTube video transcripts, generating platform-specific social media content using AI, and publishing to multiple social platforms with scheduling capabilities.

## Core Architecture Components

### 1. Application Layer
- **Framework**: Next.js 14 with App Router for full-stack capabilities
- **Language**: TypeScript throughout
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js for OAuth integrations
- **Task Queue**: BullMQ with Redis for scheduling
- **AI Integration**: OpenAI API with fallback to local models

### 2. Module Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Main dashboard
│   └── (public)/          # Landing pages
├── lib/                    # Core business logic
│   ├── youtube/           # YouTube integration
│   ├── ai/                # AI summarization
│   ├── social/            # Social media platforms
│   ├── scheduler/         # Task scheduling
│   └── database/          # Database operations
├── components/             # React components
├── hooks/                  # Custom React hooks
├── utils/                  # Utility functions
├── types/                  # TypeScript definitions
└── config/                 # Configuration files
```

### 3. Data Flow Architecture

```mermaid
graph TD
    A[YouTube URL Input] --> B[Transcript Extractor]
    B --> C{Transcript Available?}
    C -->|Yes| D[Clean Transcript]
    C -->|No| E[Whisper Transcription]
    D --> F[AI Summarizer]
    E --> F
    F --> G[Platform Formatter]
    G --> H[Twitter Format]
    G --> I[LinkedIn Format]
    G --> J[Instagram Format]
    H --> K[Content Review]
    I --> K
    J --> K
    K --> L[Scheduler]
    L --> M[Social Media APIs]
```

### 4. Database Schema

**Users Table**
- id, email, name, created_at, updated_at

**Social Accounts Table**
- id, user_id, platform, access_token, refresh_token, expires_at, username

**Videos Table**
- id, user_id, youtube_url, title, transcript, duration, processed_at

**Posts Table**
- id, video_id, platform, content, tone, status, scheduled_for, published_at

**Schedules Table**
- id, post_id, scheduled_time, retry_count, last_error

### 5. Authentication Strategy

**OAuth Providers**
- Twitter/X: OAuth 2.0 with PKCE
- LinkedIn: OAuth 2.0
- Instagram: Facebook Graph API OAuth

**Token Management**
- Encrypted storage in database
- Automatic refresh before expiration
- Rate limit tracking per platform

### 6. AI Integration Architecture

**Primary**: OpenAI GPT-4 for summarization
**Fallback**: Local model via Ollama or Hugging Face
**Prompt Engineering**: Platform-specific templates with tone variations

### 7. Scheduling System

**Queue Management**: BullMQ with Redis
**Retry Logic**: Exponential backoff for failed posts
**Rate Limiting**: Platform-specific limits and quotas
**Monitoring**: Job status tracking and notifications

### 8. Security Considerations

- OAuth tokens encrypted at rest
- API rate limiting and abuse prevention
- Input validation and sanitization
- CORS configuration for API routes
- Environment variable management

### 9. Deployment Strategy

**Development**: Docker Compose with hot reload
**Production**: 
- Next.js on Vercel or similar
- PostgreSQL managed database
- Redis for caching and queues
- CDN for static assets

### 10. Monitoring & Observability

- Application logging with Winston
- Error tracking with Sentry
- Performance monitoring
- Queue health monitoring
- Social media API quota tracking

## Implementation Phases

### Phase 1: Foundation
- Project setup and configuration
- Database schema and Prisma setup
- Basic authentication structure

### Phase 2: Core Features
- YouTube transcript extraction
- AI summarization implementation
- Basic social media formatting

### Phase 3: Integration
- OAuth implementations
- Scheduling system
- Queue management

### Phase 4: UI/UX
- Dashboard development
- Content editor
- Scheduling interface

### Phase 5: Polish
- Error handling and logging
- Testing suite
- Documentation and examples