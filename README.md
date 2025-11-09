# YouTube to Social Media Automation

A comprehensive TypeScript-based application that automates the process of extracting YouTube video transcripts, generating platform-specific social media content using AI, and publishing to multiple social platforms with scheduling capabilities.

## 🚀 Features

- **YouTube Transcript Extraction**: Extract and clean transcripts from YouTube videos
- **AI-Powered Content Generation**: Generate platform-specific social media posts using OpenAI GPT-4
- **Multi-Platform Support**: Twitter/X, LinkedIn, Instagram, and Facebook
- **OAuth Authentication**: Secure authentication with social media platforms
- **Content Scheduling**: Schedule posts for optimal publishing times
- **Queue Management**: Reliable job processing with BullMQ and Redis
- **CLI Interface**: Command-line tools for batch operations
- **Web Dashboard**: User-friendly interface for managing content
- **Export Capabilities**: Export posts in JSON, Markdown, and CSV formats

## 🏗️ Architecture

```
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── auth/              # Authentication pages
│   │   └── dashboard/         # Main dashboard
│   ├── lib/                    # Core business logic
│   │   ├── youtube/           # YouTube integration
│   │   ├── ai/                # AI summarization
│   │   ├── social/            # Social media platforms
│   │   ├── scheduler/         # Task scheduling
│   │   └── database/          # Database operations
│   ├── components/             # React components
│   ├── hooks/                  # Custom React hooks
│   ├── utils/                  # Utility functions
│   └── types/                  # TypeScript definitions
├── prisma/                     # Database schema
├── docker/                     # Docker configurations
└── docs/                       # Documentation
```

## 🛠️ Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Task Queue**: BullMQ with Redis
- **AI Integration**: OpenAI GPT-4
- **Styling**: Tailwind CSS
- **Logging**: Winston
- **Testing**: Jest

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+
- OpenAI API key
- Social media OAuth app credentials

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd youtube-social-automation
npm install
```

### 2. Environment Setup

Copy the example environment file and configure your settings:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/youtube_social_automation"

# NextAuth
NEXTAUTH_URL="http://localhost:1881"
NEXTAUTH_SECRET="your-secret-key-here"

# OpenAI
OPENAI_API_KEY="your-openai-api-key"

# Redis
REDIS_URL="redis://localhost:6379"

# OAuth (configure for each platform)
TWITTER_CLIENT_ID="your-twitter-client-id"
TWITTER_CLIENT_SECRET="your-twitter-client-secret"
LINKEDIN_CLIENT_ID="your-linkedin-client-id"
LINKEDIN_CLIENT_SECRET="your-linkedin-client-secret"
FACEBOOK_CLIENT_ID="your-facebook-client-id"
FACEBOOK_CLIENT_SECRET="your-facebook-client-secret"
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Run migrations (if needed)
npm run db:migrate
```

### 4. Start Services

```bash
# Start Redis (if not already running)
redis-server

# Start development server
npm run dev

# Start background worker (in separate terminal)
npm run worker
```

## 📖 Usage

### Web Interface

1. Navigate to `http://localhost:1881`
2. Sign in with your preferred authentication method
3. Add a YouTube URL to process
4. Review and edit generated content
5. Schedule posts for publishing

### CLI Interface

```bash
# Process a YouTube video
npm run cli process-video <youtube-url> --platforms twitter linkedin --tone professional

# List processed videos
npm run cli list-videos

# List posts
npm run cli list-posts --platform twitter --status draft

# Publish a post immediately
npm run cli publish-post <post-id>

# Check queue status
npm run cli queue-status

# Export posts
npm run cli export-posts --format json --output posts.json
```

### API Endpoints

- `GET /api/videos` - List user's videos
- `POST /api/videos` - Process new YouTube video
- `DELETE /api/videos/:id` - Delete video
- `GET /api/posts` - List posts
- `POST /api/posts` - Create new post
- `PUT /api/posts/:id` - Update post
- `POST /api/posts/:id/publish` - Publish post
- `GET /api/queue/status` - Get queue status

## 🔧 Configuration

### Platform-Specific Settings

Each social media platform has specific configuration:

**Twitter/X**:
- Max length: 280 characters
- Hashtag limit: 10
- Mention limit: 10

**LinkedIn**:
- Max length: 3000 characters
- Hashtag limit: 30
- Mention limit: 10

**Instagram**:
- Max length: 2200 characters
- Hashtag limit: 30
- Mention limit: 10

**Facebook**:
- Max length: 63206 characters
- Hashtag limit: 20
- Mention limit: 10

### AI Configuration

```typescript
const aiConfig = {
  model: 'gpt-4',
  maxTokens: 1000,
  temperature: 0.7,
  tone: 'professional' | 'educational' | 'casual' | 'inspirational'
};
```

## 🔒 Security

- OAuth tokens are encrypted at rest using AES-256
- API rate limiting to prevent abuse
- Input validation and sanitization
- CORS configuration for API routes
- Environment variable validation

## 📊 Monitoring

The application includes comprehensive logging and monitoring:

- Application logs with Winston
- Error tracking with structured logging
- Queue health monitoring
- Social media API quota tracking
- Performance metrics

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- --testPathPattern=youtube

# Generate coverage report
npm test -- --coverage
```

## 🐳 Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📈 Performance Optimization

- Database indexing for common queries
- Redis caching for frequently accessed data
- Background job processing
- CDN for static assets
- Connection pooling

## 🔧 Troubleshooting

### Common Issues

**Database Connection Issues**:
- Ensure PostgreSQL is running
- Check DATABASE_URL configuration
- Verify database exists

**Redis Connection Issues**:
- Ensure Redis is running
- Check REDIS_URL configuration
- Verify Redis is accessible

**OAuth Authentication Issues**:
- Verify OAuth app credentials
- Check callback URLs
- Ensure proper permissions

**AI API Issues**:
- Verify OpenAI API key
- Check API quota limits
- Monitor API usage

### Debug Mode

Enable debug logging:

```bash
DEBUG=* npm run dev
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, please:
1. Check the troubleshooting section
2. Review the GitHub issues
3. Create a new issue with detailed information

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [BullMQ Documentation](https://docs.bullmq.io/)
- [OpenAI API Documentation](https://platform.openai.com/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)

---

Built with ❤️ using Next.js, TypeScript, and AI