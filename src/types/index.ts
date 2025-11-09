// Core types for the YouTube to Social Media Automation system

export interface YouTubeVideo {
  id: string;
  url: string;
  title: string;
  transcript: string;
  duration?: number;
  processedAt: Date;
}

export interface SocialPost {
  id: string;
  platform: Platform;
  content: string;
  tone: Tone;
  status: PostStatus;
  scheduledFor?: Date;
  publishedAt?: Date;
}

export interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

export interface SummarizedContent {
  twitter: string[];
  linkedin: string;
  instagram: string;
  hashtags: string[];
}

export interface PlatformConfig {
  maxLength: number;
  hashtagLimit: number;
  mentionLimit: number;
  urlLimit: number;
}

export interface AuthToken {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scope?: string[];
}

export interface ScheduleJob {
  id: string;
  postId: string;
  scheduledTime: Date;
  retryCount: number;
  maxRetries: number;
  status: ScheduleStatus;
}

// Enums
export enum Platform {
  TWITTER = 'TWITTER',
  LINKEDIN = 'LINKEDIN',
  INSTAGRAM = 'INSTAGRAM',
  FACEBOOK = 'FACEBOOK'
}

export enum Tone {
  PROFESSIONAL = 'PROFESSIONAL',
  EDUCATIONAL = 'EDUCATIONAL',
  CASUAL = 'CASUAL',
  INSPIRATIONAL = 'INSPIRATIONAL',
  NEUTRAL = 'NEUTRAL'
}

export enum PostStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED'
}

export enum ScheduleStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED'
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Error types
export interface AppError extends Error {
  code: string;
  statusCode: number;
  isOperational: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
}

// Configuration types
export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  openaiApiKey: string;
  nextAuthSecret: string;
  nextAuthUrl: string;
  socialAuth: {
    twitter: OAuthConfig;
    linkedin: OAuthConfig;
    facebook: OAuthConfig;
  };
}

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

// AI types
export interface AIRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  model?: string;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// Queue types
export interface QueueJob {
  id: string;
  data: any;
  attempts: number;
  maxAttempts: number;
  delay?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
}

// Export types
export interface ExportOptions {
  format: 'json' | 'markdown' | 'csv';
  includeTranscript: boolean;
  includePosts: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// Social media posting result
export interface SocialPostResult {
  success: boolean;
  platform: Platform;
  postId: string;
  postUrl: string;
  publishedAt: Date;
  error?: string;
}

// Platform-specific content
export interface PlatformContent {
  twitter: string;
  linkedin: string;
  instagram: string;
  hashtags: string[];
}

// Transcript processing result
export interface TranscriptResult {
  transcript: string;
  title: string;
  duration?: number;
  segments?: TranscriptSegment[];
}

// Video processing result
export interface VideoProcessingResult {
  videoId: string;
  youtubeUrl: string;
  title: string;
  transcript: string;
  duration?: number;
  processedAt: Date;
}

// Content generation result
export interface ContentGenerationResult {
  twitter: string;
  linkedin: string;
  instagram: string;
  hashtags: string[];
  tone: Tone;
  platforms: Platform[];
}