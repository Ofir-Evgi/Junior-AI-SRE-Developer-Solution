import { register, collectDefaultMetrics, Histogram, Counter } from 'prom-client';

// Collect default Node.js metrics
collectDefaultMetrics();

// HTTP request duration histogram
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10]
});

// HTTP request counter
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

// Business metrics for eCommerce journey
export const loginAttemptsTotal = new Counter({
  name: 'ecommerce_login_attempts_total',
  help: 'Total number of login attempts',
  labelNames: ['status']
});

export const loginFailuresTotal = new Counter({
  name: 'ecommerce_login_failures_total',
  help: 'Total number of login failures',
  labelNames: ['reason']
});

export const catalogRequestsTotal = new Counter({
  name: 'ecommerce_catalog_requests_total',
  help: 'Total number of catalog requests',
  labelNames: ['type', 'has_search', 'has_category']
});

export const cartActionsTotal = new Counter({
  name: 'ecommerce_cart_actions_total',
  help: 'Total number of cart actions',
  labelNames: ['action']
});

export const checkoutAttemptsTotal = new Counter({
  name: 'ecommerce_checkout_attempts_total',
  help: 'Total number of checkout attempts',
  labelNames: ['status']
});

export const checkoutDuration = new Histogram({
  name: 'ecommerce_checkout_duration_seconds',
  help: 'Duration of checkout operations in seconds',
  labelNames: ['status'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30]
});

export const paymentAttemptsTotal = new Counter({
  name: 'ecommerce_payment_attempts_total',
  help: 'Total number of payment attempts',
  labelNames: ['status']
});

export const paymentFailuresTotal = new Counter({
  name: 'ecommerce_payment_failures_total',
  help: 'Total number of payment failures',
  labelNames: ['reason']
});

export const paymentDuration = new Histogram({
  name: 'ecommerce_payment_duration_seconds',
  help: 'Duration of payment operations in seconds',
  labelNames: ['status'],
  buckets: [0.1, 0.2, 0.5, 1, 2, 5]
});

// Export the register for the /metrics endpoint
export { register };