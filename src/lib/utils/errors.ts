import { AppError as AppErrorType } from '@/types';

/**
 * Custom Application Error Class
 * Extends the built-in Error class with additional properties for better error handling
 */
export class AppError extends Error implements AppErrorType {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    isOperational: boolean = true
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }

    // Set the prototype explicitly to ensure instanceof works correctly
    Object.setPrototypeOf(this, AppError.prototype);
  }

  /**
   * Convert error to JSON representation
   */
  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        statusCode: this.statusCode,
      },
    };
  }

  /**
   * Get error summary for logging
   */
  getSummary() {
    return `${this.code}: ${this.message} (Status: ${this.statusCode})`;
  }
}

/**
 * Error codes for different types of errors
 */
export const ErrorCodes = {
  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_URL: 'INVALID_URL',
  
  // Authentication errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  
  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  NO_TRANSCRIPT: 'NO_TRANSCRIPT',
  TRANSCRIPT_DISABLED: 'TRANSCRIPT_DISABLED',
  VIDEO_UNAVAILABLE: 'VIDEO_UNAVAILABLE',
  
  // API errors
  API_ERROR: 'API_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  
  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  
  // Queue errors
  QUEUE_ERROR: 'QUEUE_ERROR',
  JOB_FAILED: 'JOB_FAILED',
  MAX_RETRIES_EXCEEDED: 'MAX_RETRIES_EXCEEDED',
  
  // AI errors
  AI_PROCESSING_ERROR: 'AI_PROCESSING_ERROR',
  MODEL_UNAVAILABLE: 'MODEL_UNAVAILABLE',
  
  // Generic errors
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

/**
 * Helper function to create common error types
 */
export const createError = {
  validation: (message: string, field?: string) => 
    new AppError(
      field ? `${field}: ${message}` : message,
      ErrorCodes.VALIDATION_ERROR,
      400
    ),
  
  notFound: (resource: string, id?: string) =>
    new AppError(
      id ? `${resource} with ID ${id} not found` : `${resource} not found`,
      ErrorCodes.NOT_FOUND,
      404
    ),
  
  unauthorized: (message: string = 'Unauthorized') =>
    new AppError(message, ErrorCodes.UNAUTHORIZED, 401),
  
  forbidden: (message: string = 'Forbidden') =>
    new AppError(message, ErrorCodes.FORBIDDEN, 403),
  
  rateLimit: (retryAfter?: number) =>
    new AppError(
      retryAfter 
        ? `Rate limit exceeded. Retry after ${retryAfter} seconds.`
        : 'Rate limit exceeded',
      ErrorCodes.RATE_LIMIT_EXCEEDED,
      429
    ),
  
  apiError: (service: string, message?: string) =>
    new AppError(
      message || `Error connecting to ${service} API`,
      ErrorCodes.EXTERNAL_API_ERROR,
      502
    ),
  
  databaseError: (message: string) =>
    new AppError(message, ErrorCodes.DATABASE_ERROR, 500),
  
  queueError: (jobName: string, error?: string) =>
    new AppError(
      error || `Queue job ${jobName} failed`,
      ErrorCodes.JOB_FAILED,
      500
    ),
  
  aiError: (model: string, error?: string) =>
    new AppError(
      error || `AI model ${model} processing failed`,
      ErrorCodes.AI_PROCESSING_ERROR,
      500
    ),
  
  internal: (message: string = 'Internal server error') =>
    new AppError(message, ErrorCodes.INTERNAL_SERVER_ERROR, 500),
};

/**
 * Error handler middleware for Express/Next.js
 */
export function errorHandler(error: any, req?: any, res?: any, next?: any) {
  // Log the error
  console.error('Error occurred:', error);

  // If it's our custom AppError, handle it specially
  if (error instanceof AppError) {
    if (res) {
      return res.status(error.statusCode).json(error.toJSON());
    }
    return error;
  }

  // Handle Prisma errors
  if (error.code === 'P2002') {
    const appError = createError.validation('This record already exists');
    if (res) {
      return res.status(appError.statusCode).json(appError.toJSON());
    }
    return appError;
  }

  if (error.code === 'P2025') {
    const appError = createError.notFound('Record');
    if (res) {
      return res.status(appError.statusCode).json(appError.toJSON());
    }
    return appError;
  }

  // Handle other database errors
  if (error.code?.startsWith('P')) {
    const appError = createError.databaseError('Database operation failed');
    if (res) {
      return res.status(appError.statusCode).json(appError.toJSON());
    }
    return appError;
  }

  // Handle validation errors
  if (error.name === 'ValidationError' || error.name === 'ZodError') {
    const appError = createError.validation('Validation failed');
    if (res) {
      return res.status(appError.statusCode).json(appError.toJSON());
    }
    return appError;
  }

  // Default to internal server error
  const appError = createError.internal();
  if (res) {
    return res.status(appError.statusCode).json(appError.toJSON());
  }
  return appError;
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler(fn: Function) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        throw lastError;
      }

      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

/**
 * Rate limiter with sliding window
 */
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private windowMs: number;
  private maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    // Clean old requests
    if (!this.requests.has(identifier)) {
      this.requests.set(identifier, []);
    }

    const userRequests = this.requests.get(identifier)!;
    const validRequests = userRequests.filter(timestamp => timestamp > windowStart);
    
    this.requests.set(identifier, validRequests);

    if (validRequests.length >= this.maxRequests) {
      return false;
    }

    userRequests.push(now);
    return true;
  }

  getRetryAfter(identifier: string): number {
    const userRequests = this.requests.get(identifier) || [];
    if (userRequests.length === 0) return 0;

    const oldestRequest = Math.min(...userRequests);
    const retryAfter = Math.ceil((oldestRequest + this.windowMs - Date.now()) / 1000);
    return Math.max(0, retryAfter);
  }
}

export default AppError;