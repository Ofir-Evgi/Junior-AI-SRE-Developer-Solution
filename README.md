# eCommerce SRE Store - Complete Observability Stack

This is a fully instrumented eCommerce application with comprehensive SRE observability capabilities including metrics collection, structured logging, dashboards, and AI-powered monitoring analysis.

## Stack

- **Backend**: Node.js + Express + TypeScript (Port 4000)
- **Frontend**: React 18 + Vite + TypeScript (Port 5173)
- **Database**: MySQL 8.4 (Port 3306)
- **Metrics**: Prometheus (Port 9090)
- **Visualization**: Grafana (Port 3000)
- **Logging**: Elasticsearch (Port 9200)
- **AI Observer**: Node.js service (Port 7000)
- **Container Orchestration**: Docker Compose

## Quick Start

```bash
docker-compose up -d
```

**Service URLs:**
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3000 (admin/admin)
- **Elasticsearch**: http://localhost:9200
- **AI Observer**: http://localhost:7000

**Demo credentials**: `demo@example.com` / `demopass`

## Observability Features

### ✅ Implemented Components
- **Metrics Collection**: Prometheus-format metrics for HTTP requests, system resources, and business KPIs
- **Structured Logging**: JSON-formatted logs with correlation IDs and structured fields
- **Real-time Dashboards**: Grafana dashboard with key SRE metrics and visualizations
- **Log Aggregation**: Elasticsearch for centralized log storage and search
- **AI-Powered Analysis**: Intelligent observability queries via AI Observer service

### Key Metrics Tracked
- HTTP request rates, response times, and error rates
- System metrics (CPU, memory, Node.js heap)
- Business metrics (orders, revenue, cart operations)
- Database performance and connection metrics
- Authentication and security events

## Dashboard Walkthrough

### Grafana Dashboard (http://localhost:3000)
1. **System Overview Panel**: High-level health indicators
2. **HTTP Metrics**: Request rates, response times, status code distributions
3. **Business Metrics**: Orders, revenue, cart operations over time
4. **System Resources**: CPU usage, memory consumption, Node.js heap metrics
5. **Error Tracking**: Error rates and recent error patterns

**Key Visualizations:**
- Request rate trends with 5-minute moving averages
- Response time histograms showing P50, P95, P99 percentiles
- Error rate alerts with threshold indicators
- Business KPI trends for revenue and order volume

## AI Observer Usage

The AI Observer service provides intelligent analysis of your observability data:

### Sample Queries
```bash
# Check for system errors
curl -X POST http://localhost:7000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Are there any errors in the system?"}'

# Performance analysis
curl -X POST http://localhost:7000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "How is the system performance?"}'

# Traffic analysis
curl -X POST http://localhost:7000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the current traffic load?"}'

# Health check
curl http://localhost:7000/health

# Get metrics catalog
curl http://localhost:7000/metrics-catalog
```

### AI Observer Features
- **Deterministic Analysis**: Provides consistent insights without requiring external AI services
- **Multi-source Correlation**: Combines Prometheus metrics and Elasticsearch logs
- **Intelligent Recommendations**: Context-aware suggestions based on query patterns
- **Structured Responses**: JSON format with findings, analysis, and actionable recommendations

## API Surface

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/signup | — | Create account, returns JWT |
| POST | /api/auth/login | — | Login, returns JWT |
| GET | /api/products | — | List products (supports `?search=` and `?category=`) |
| GET | /api/products/:id | — | Get single product |
| GET | /api/products/:id/related | — | "Customers also bought" (self-join, deliberately slow) |
| GET | /api/cart | JWT | Get current user's cart |
| POST | /api/cart/items | JWT | Add item to cart |
| DELETE | /api/cart/items/:productId | JWT | Remove item from cart |
| POST | /api/checkout | JWT | Convert cart to order, returns `order_id` |
| GET | /api/checkout/:orderId | JWT | Get order details and items |
| POST | /api/payment | JWT | Pay an order (mock provider) |
| GET | /healthz | — | Health check |
| GET | /metrics | — | Prometheus metrics endpoint |

## User Journey

Browse catalog → add to cart → checkout (creates an order, decrements stock)
→ payment (calls mock provider, 120–450ms latency, ~8% failure rate) → success
page.

The payment failure rate is controlled by the `PAYMENT_FAILURE_RATE` env var
(default `0.08`). Set it to `0.5` to make failures common enough to show up on
a dashboard immediately.

## Observability Scenarios

### Performance Testing
1. Increase payment failure rate: `PAYMENT_FAILURE_RATE=0.5`
2. Watch error rate metrics spike in Grafana
3. Query AI Observer: "Why are payment errors increasing?"
4. Check structured logs for payment failure patterns

### Load Testing
1. Generate traffic to the application
2. Monitor request rate and response time metrics
3. Watch for resource utilization increases
4. Use AI Observer to analyze performance trends

### Error Investigation
1. Check error rate panels in Grafana
2. Search Elasticsearch logs for error patterns
3. Use correlation IDs to trace requests
4. Query AI Observer for automated error analysis

## Architecture Tradeoffs

### Implemented Solutions
- **MySQL over SQLite**: Better production readiness and connection pooling
- **Elasticsearch**: Centralized logging with powerful search capabilities
- **Prometheus**: Industry-standard metrics collection with excellent ecosystem
- **Grafana**: Rich visualization with alerting capabilities
- **AI Observer**: Deterministic analysis without external dependencies

### Design Decisions
- **No External AI Dependencies**: AI Observer works without API keys for assignment completion
- **Structured Logging**: JSON format with correlation IDs for better traceability
- **Comprehensive Metrics**: Both technical and business metrics for complete observability
- **Docker Compose**: Simple orchestration suitable for development and testing

## Manual Fixes Applied

### Database Migration
- Migrated from SQLite to MySQL for better production characteristics
- Updated connection handling and query syntax
- Added proper connection pooling and health checks

### Logging Infrastructure
- Implemented structured JSON logging with Winston
- Added correlation ID middleware for request tracing
- Configured log shipping to Elasticsearch

### Metrics Implementation
- Added Prometheus client library and metrics collection
- Implemented custom business metrics (orders, revenue, cart operations)
- Created comprehensive metrics endpoint with proper labels

### Service Integration
- Configured Prometheus scraping for all services
- Set up Grafana data sources and dashboard provisioning
- Implemented AI Observer with internal tool integration

## Documentation

- **initial.md**: Project setup and initial state documentation
- **AI_LOG.md**: AI Observer implementation details and architecture decisions
- **observability/guidelines-and-capabilities.md**: Comprehensive observability best practices
- **observability/metric-catalog.md**: Complete catalog of available metrics with usage examples

## Project Layout

```
.
├── docker-compose.yml
├── README.md
├── initial.md
├── AI_LOG.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          Express app entry point
│       ├── config.ts         Env-driven config
│       ├── db.ts             MySQL init + schema
│       ├── auth.ts           JWT sign + requireAuth middleware
│       ├── util.ts           asyncHandler, HttpError, sleep
│       ├── seed.ts           120 products + demo user
│       ├── logger.ts         Structured logging setup
│       ├── metrics.ts        Prometheus metrics definitions
│       ├── middleware/
│       │   ├── logging.ts    Request logging middleware
│       │   └── metrics.ts    Metrics collection middleware
│       └── routes/
│           ├── auth.ts
│           ├── products.ts
│           ├── cart.ts
│           ├── checkout.ts
│           └── payment.ts
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── api.ts            Typed fetch wrapper
│       ├── styles.css
│       └── pages/
│           ├── Login.tsx
│           ├── Products.tsx
│           ├── Cart.tsx
│           ├── Checkout.tsx
│           ├── Payment.tsx
│           └── OrderSuccess.tsx
├── ai-observer/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       └── index.js          AI Observer service
└── observability/
    ├── guidelines-and-capabilities.md
    ├── metric-catalog.md
    ├── prometheus/
    │   └── prometheus.yml
    └── grafana/
        ├── provisioning/
        │   ├── datasources/
        │   │   └── prometheus.yml
        │   └── dashboards/
        │       └── dashboard.yml
        └── dashboards/
            └── ecommerce-observability.json