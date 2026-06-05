# Metric Catalog

## Overview
This document catalogs all available metrics in the SRE Store observability stack.

## HTTP Metrics

### `http_requests_total`
- **Type**: Counter
- **Description**: Total number of HTTP requests
- **Labels**: 
  - `method`: HTTP method (GET, POST, PUT, DELETE)
  - `route`: API route path
  - `status_code`: HTTP response status code
- **Usage**: Request rate monitoring, error rate calculation

### `http_request_duration_seconds`
- **Type**: Histogram
- **Description**: HTTP request duration in seconds
- **Labels**: 
  - `method`: HTTP method
  - `route`: API route path
  - `status_code`: HTTP response status code
- **Buckets**: 0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10
- **Usage**: Response time analysis, SLA monitoring

### `http_requests_in_flight`
- **Type**: Gauge
- **Description**: Current number of HTTP requests being processed
- **Labels**: None
- **Usage**: Concurrency monitoring, load analysis

## System Metrics

### `process_cpu_user_seconds_total`
- **Type**: Counter
- **Description**: Total user CPU time spent in seconds
- **Labels**: None
- **Usage**: CPU utilization monitoring

### `process_resident_memory_bytes`
- **Type**: Gauge
- **Description**: Resident memory size in bytes
- **Labels**: None
- **Usage**: Memory usage monitoring

### `nodejs_heap_size_total_bytes`
- **Type**: Gauge
- **Description**: Process heap size in bytes
- **Labels**: None
- **Usage**: Node.js memory monitoring

### `nodejs_heap_size_used_bytes`
- **Type**: Gauge
- **Description**: Process heap size used in bytes
- **Labels**: None
- **Usage**: Memory leak detection

## Business Metrics

### `orders_total`
- **Type**: Counter
- **Description**: Total number of orders placed
- **Labels**: 
  - `status`: Order status (pending, completed, failed)
- **Usage**: Business performance monitoring

### `revenue_total`
- **Type**: Counter
- **Description**: Total revenue in cents
- **Labels**: 
  - `currency`: Currency code (USD)
- **Usage**: Revenue tracking, business analytics

### `cart_operations_total`
- **Type**: Counter
- **Description**: Total cart operations
- **Labels**: 
  - `operation`: Operation type (add, remove, update, clear)
- **Usage**: User behavior analysis

### `products_viewed_total`
- **Type**: Counter
- **Description**: Total product views
- **Labels**: 
  - `product_id`: Product identifier
- **Usage**: Product popularity tracking

## Database Metrics

### `mysql_connections_active`
- **Type**: Gauge
- **Description**: Number of active MySQL connections
- **Labels**: None
- **Usage**: Connection pool monitoring

### `mysql_queries_total`
- **Type**: Counter
- **Description**: Total number of MySQL queries
- **Labels**: 
  - `query_type`: Query type (SELECT, INSERT, UPDATE, DELETE)
- **Usage**: Database load monitoring

### `mysql_query_duration_seconds`
- **Type**: Histogram
- **Description**: MySQL query duration in seconds
- **Labels**: 
  - `query_type`: Query type
- **Usage**: Database performance monitoring

## Authentication Metrics

### `auth_attempts_total`
- **Type**: Counter
- **Description**: Total authentication attempts
- **Labels**: 
  - `result`: Authentication result (success, failure)
  - `method`: Authentication method (login, register)
- **Usage**: Security monitoring

### `jwt_tokens_issued_total`
- **Type**: Counter
- **Description**: Total JWT tokens issued
- **Labels**: None
- **Usage**: Session management monitoring

## Error Metrics

### `errors_total`
- **Type**: Counter
- **Description**: Total application errors
- **Labels**: 
  - `error_type`: Error category
  - `severity`: Error severity (error, warning)
- **Usage**: Error rate monitoring

## Custom Application Metrics

### `payment_processing_duration_seconds`
- **Type**: Histogram
- **Description**: Payment processing duration
- **Labels**: 
  - `payment_method`: Payment method used
  - `result`: Processing result (success, failure)
- **Usage**: Payment system performance

### `inventory_updates_total`
- **Type**: Counter
- **Description**: Total inventory updates
- **Labels**: 
  - `product_id`: Product identifier
  - `operation`: Update operation (increase, decrease)
- **Usage**: Inventory management monitoring

## Metric Collection Guidelines

### Naming Conventions
- Use snake_case for metric names
- Include units in metric names (e.g., `_seconds`, `_bytes`)
- Use descriptive names that indicate what is being measured

### Label Best Practices
- Keep cardinality low (< 1000 unique combinations)
- Use consistent label names across metrics
- Avoid high-cardinality labels (user IDs, timestamps)

### Metric Types
- **Counter**: Monotonically increasing values (requests, errors)
- **Gauge**: Values that can go up and down (memory, connections)
- **Histogram**: Distribution of values (response times, sizes)
- **Summary**: Similar to histogram with quantiles

## Query Examples

### Request Rate
```promql
rate(http_requests_total[5m])
```

### Error Rate
```promql
rate(http_requests_total{status_code=~"5.."}[5m]) / rate(http_requests_total[5m])
```

### 95th Percentile Response Time
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

### Memory Usage
```promql
process_resident_memory_bytes / 1024 / 1024
```

## Alerting Thresholds

### Critical Alerts
- Error rate > 5%
- 95th percentile response time > 2s
- Memory usage > 90%
- Database connections > 80% of pool

### Warning Alerts
- Error rate > 1%
- 95th percentile response time > 1s
- Memory usage > 70%
- Database connections > 60% of pool