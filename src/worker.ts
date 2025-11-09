#!/usr/bin/env node

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local first, then .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { queueManager } from '@/lib/queue/queue-manager';
import { logInfo, logError } from '@/lib/utils/logger';
import { connectPrisma, disconnectPrisma } from '@/lib/database/client';

async function startWorker() {
  logInfo('Starting background worker...');
  
  try {
    // Connect to database
    await connectPrisma();
    
    // Initialize queue manager
    await queueManager.initialize();
    
    logInfo('Background worker started successfully');
    
    // Graceful shutdown handlers
    const gracefulShutdown = async (signal: string) => {
      logInfo(`Received ${signal}, shutting down gracefully...`);
      
      try {
        await queueManager.close();
        await disconnectPrisma();
        logInfo('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        logError('Error during graceful shutdown', error);
        process.exit(1);
      }
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    // Keep the worker alive
    process.on('uncaughtException', (error) => {
      logError('Uncaught Exception:', error);
      process.exit(1);
    });
    
    process.on('unhandledRejection', (reason: any) => {
      logError('Unhandled Rejection:', reason);
      process.exit(1);
    });
    
  } catch (error) {
    logError('Failed to start worker:', error);
    process.exit(1);
  }
}

// Start the worker
if (require.main === module) {
  startWorker().catch((error) => {
    logError('Worker crashed:', error);
    process.exit(1);
  });
}

export { startWorker };