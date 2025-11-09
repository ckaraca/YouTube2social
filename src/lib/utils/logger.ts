import winston from 'winston';
import { appConfig } from '@/lib/config';

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level}]: ${stack || message}`;
  })
);

// File format (without colorization)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create logger instance
const logger = winston.createLogger({
  level: appConfig.nodeEnv === 'development' ? 'debug' : 'info',
  format: logFormat,
  transports: [
    // Console transport
    new winston.transports.Console({
      format: logFormat,
      handleExceptions: true,
    }),
  ],
  exitOnError: false,
});

// Add file transports in production
if (appConfig.nodeEnv === 'production') {
  logger.add(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  logger.add(
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create a stream object for Morgan middleware
export const stream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

// Helper functions for different log levels
export const logInfo = (message: string, meta?: any) => {
  logger.info(message, meta);
};

export const logError = (message: string, error?: Error | any) => {
  logger.error(message, error);
};

export const logWarn = (message: string, meta?: any) => {
  logger.warn(message, meta);
};

export const logDebug = (message: string, meta?: any) => {
  logger.debug(message, meta);
};

// Database query logger
export const logQuery = (query: string, params?: any[], duration?: number) => {
  logger.debug('Database Query', {
    query,
    params,
    duration: duration ? `${duration}ms` : undefined,
  });
};

// API request logger
export const logApiRequest = (method: string, url: string, statusCode: number, duration?: number) => {
  logger.info('API Request', {
    method,
    url,
    statusCode,
    duration: duration ? `${duration}ms` : undefined,
  });
};

// Social media API logger
export const logSocialApi = (platform: string, action: string, status: string, error?: any) => {
  const message = `Social API: ${platform} - ${action} - ${status}`;
  if (error) {
    logger.error(message, error);
  } else {
    logger.info(message);
  }
};

// Queue job logger
export const logQueueJob = (jobName: string, jobId: string, status: string, error?: any) => {
  const message = `Queue Job: ${jobName} - ${jobId} - ${status}`;
  if (error) {
    logger.error(message, error);
  } else {
    logger.info(message);
  }
};

// AI processing logger
export const logAIProcessing = (model: string, tokens: number, duration: number) => {
  logger.info('AI Processing', {
    model,
    tokens,
    duration: `${duration}ms`,
  });
};

// Export the main logger
export default logger;