import { Request, Response, NextFunction } from 'express';
import { logger } from '../logger.js';

// Import AuthUser interface from auth module
import type { AuthUser } from '../auth.js';

// Extend Request interface to include user and other context
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      cart_id?: number;
      checkout_id?: number;
    }
  }
}

// Normalize route paths to avoid high cardinality (same logic as metrics middleware)
function normalizeRoute(path: string): string {
  // Handle exact matches first
  if (path === '/healthz') return '/healthz';
  if (path === '/metrics') return '/metrics';
  
  // Handle API routes with ID normalization
  if (path.startsWith('/api/')) {
    // Replace numeric IDs with :id placeholder
    let normalized = path.replace(/\/\d+/g, '/:id');
    
    // Return the normalized API path directly
    return normalized;
  }
  
  return 'unknown';
}

export function loggingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();
  
  // Continue to next middleware
  next();
  
  // Log after response is sent
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    // Use originalUrl to get the full path, then extract just the path part (without query string)
    const fullPath = req.originalUrl.split('?')[0];
    const route = normalizeRoute(fullPath);
    const method = req.method;
    const statusCode = res.statusCode;
    
    // Build log data
    const logData: any = {
      method,
      route,
      status_code: statusCode,
      duration_ms: duration
    };
    
    // Add user context if available
    if (req.user?.id) {
      logData.user_id = req.user.id;
    }
    
    // Add cart context if available
    if (req.cart_id) {
      logData.cart_id = req.cart_id;
    }
    
    // Add checkout context if available
    if (req.checkout_id) {
      logData.checkout_id = req.checkout_id;
    }
    
    // Add error message for error status codes
    if (statusCode >= 400) {
      logData.error_message = `HTTP ${statusCode}`;
    }
    
    // Log the HTTP request
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    logger[level]('http_request', logData);
  });
}