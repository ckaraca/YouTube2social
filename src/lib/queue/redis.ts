import { Redis } from 'ioredis';
import { appConfig } from '@/lib/config';
import { logError } from '@/lib/utils/logger';

// Create Redis connection with BullMQ-compatible settings
export const redis = new Redis(appConfig.redisUrl, {
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
});

// Handle Redis connection events
redis.on('connect', () => {
  console.log('✅ Redis connected successfully');
});

redis.on('error', (error) => {
  logError('Redis connection error:', error);
});

redis.on('close', () => {
  console.log('❌ Redis connection closed');
});

redis.on('reconnecting', () => {
  console.log('🔄 Redis reconnecting...');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  await redis.disconnect();
});

export default redis;