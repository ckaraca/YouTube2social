// Simple configuration without dotenv for now
export const appConfig = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '1881'),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://localhost:5432/youtube_social',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  redisPassword: process.env.REDIS_PASSWORD,
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  nextAuthSecret: process.env.NEXTAUTH_SECRET || 'your-secret-key',
  nextAuthUrl: process.env.NEXTAUTH_URL || 'http://localhost:1881',
  
  socialAuth: {
    twitter: {
      clientId: process.env.TWITTER_CLIENT_ID || '',
      clientSecret: process.env.TWITTER_CLIENT_SECRET || '',
      callbackUrl: process.env.TWITTER_CALLBACK_URL || 'http://localhost:1881/api/auth/callback/twitter',
    },
    linkedin: {
      clientId: process.env.LINKEDIN_CLIENT_ID || '',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
      callbackUrl: process.env.LINKEDIN_CALLBACK_URL || 'http://localhost:1881/api/auth/callback/linkedin',
    },
    facebook: {
      clientId: process.env.FACEBOOK_CLIENT_ID || '',
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET || '',
      callbackUrl: process.env.FACEBOOK_CALLBACK_URL || 'http://localhost:1881/api/auth/callback/facebook',
    },
  },
  
  whisperApiKey: process.env.WHISPER_API_KEY,
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
} as const;

// Platform-specific configurations
export const platformConfig = {
  twitter: {
    maxLength: 280,
    hashtagLimit: 10,
    mentionLimit: 10,
    urlLimit: 1,
    apiVersion: '2',
  },
  linkedin: {
    maxLength: 3000,
    hashtagLimit: 30,
    mentionLimit: 10,
    urlLimit: 5,
    apiVersion: 'v2',
  },
  instagram: {
    maxLength: 2200,
    hashtagLimit: 30,
    mentionLimit: 10,
    urlLimit: 1,
    apiVersion: 'v1',
  },
  facebook: {
    maxLength: 63206,
    hashtagLimit: 20,
    mentionLimit: 10,
    urlLimit: 5,
    apiVersion: 'v18.0',
  },
} as const;

// AI configuration
export const aiConfig = {
  openai: {
    model: 'gpt-4',
    maxTokens: 1000,
    temperature: 0.7,
    topP: 1,
    frequencyPenalty: 0,
    presencePenalty: 0,
  },
  fallback: {
    model: 'llama2',
    maxTokens: 1000,
    temperature: 0.7,
  },
} as const;

// Queue configuration
export const queueConfig = {
  redis: {
    connection: {
      host: process.env.REDIS_URL?.split('://')?.[1]?.split(':')?.[0] || 'localhost',
      port: parseInt(process.env.REDIS_URL?.split(':')?.[2] || '6379'),
      password: process.env.REDIS_PASSWORD,
    },
  },
  jobs: {
    defaultAttempts: 3,
    defaultDelay: 0,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
} as const;

// Security configuration
export const securityConfig = {
  encryption: {
    algorithm: 'aes-256-cbc',
    keyLength: 32,
    ivLength: 16,
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
  },
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? ['https://yourdomain.com']
      : ['http://localhost:1881'],
    credentials: true,
  },
} as const;

// Export type definitions
export type AppConfig = typeof appConfig;
export type PlatformConfig = typeof platformConfig;
export type AIConfig = typeof aiConfig;
export type QueueConfig = typeof queueConfig;
export type SecurityConfig = typeof securityConfig;