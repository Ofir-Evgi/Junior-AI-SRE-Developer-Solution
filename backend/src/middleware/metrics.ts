import { Request, Response, NextFunction } from 'express';
import { httpRequestDuration, httpRequestsTotal } from '../metrics.js';

// Normalize route paths to avoid high cardinality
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

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();
  
  // Continue to next middleware
  next();
  
  // Collect metrics after response is sent
  res.on('finish', () => {
    const duration = (Date.now() - startTime) / 1000;
    // Use originalUrl to get the full path, then extract just the path part (without query string)
    const fullPath = req.originalUrl.split('?')[0];
    const route = normalizeRoute(fullPath);
    const method = req.method;
    const statusCode = res.statusCode.toString();
    
    // Record HTTP metrics
    httpRequestDuration
      .labels(method, route, statusCode)
      .observe(duration);
    
    httpRequestsTotal
      .labels(method, route, statusCode)
      .inc();
  });
}
