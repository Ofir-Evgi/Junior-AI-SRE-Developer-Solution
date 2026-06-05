const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 7000;

// Configuration
const PROMETHEUS_URL = process.env.PROMETHEUS_URL || 'http://localhost:9090';
const ELASTICSEARCH_URL = process.env.ELASTICSEARCH_URL || 'http://localhost:9200';

app.use(cors());
app.use(express.json());

// Internal tools
async function query_prometheus(query) {
  try {
    const response = await axios.get(`${PROMETHEUS_URL}/api/v1/query`, {
      params: { query },
      timeout: 5000
    });
    return response.data;
  } catch (error) {
    console.error('Prometheus query error:', error.message);
    return { status: 'error', error: error.message };
  }
}

async function search_logs(query) {
  try {
    const searchBody = {
      query: {
        query_string: {
          query: query || '*',
          default_field: 'message'
        }
      },
      size: 100,
      sort: [{ '@timestamp': { order: 'desc' } }]
    };

    const response = await axios.post(`${ELASTICSEARCH_URL}/logs-*/_search`, searchBody, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });
    
    return response.data;
  } catch (error) {
    console.error('Elasticsearch search error:', error.message);
    return { error: error.message, hits: { hits: [] } };
  }
}

function get_metric_catalog() {
  return {
    http_metrics: [
      'http_requests_total',
      'http_request_duration_seconds',
      'http_requests_in_flight'
    ],
    system_metrics: [
      'process_cpu_user_seconds_total',
      'process_resident_memory_bytes',
      'nodejs_heap_size_total_bytes'
    ],
    business_metrics: [
      'orders_total',
      'revenue_total',
      'cart_operations_total'
    ],
    database_metrics: [
      'mysql_connections_active',
      'mysql_queries_total'
    ]
  };
}

// Deterministic fallback analysis
function generateFallbackAnalysis(question, prometheusData, logsData) {
  const analysis = {
    question: question,
    timestamp: new Date().toISOString(),
    analysis_type: 'deterministic_fallback',
    findings: []
  };

  // Analyze metrics if available
  if (prometheusData && prometheusData.data && prometheusData.data.result) {
    const results = prometheusData.data.result;
    if (results.length > 0) {
      analysis.findings.push({
        type: 'metric_analysis',
        summary: `Found ${results.length} metric data points`,
        details: results.slice(0, 3).map(r => ({
          metric: r.metric,
          value: r.value ? r.value[1] : 'N/A'
        }))
      });
    }
  }

  // Analyze logs if available
  if (logsData && logsData.hits && logsData.hits.hits) {
    const logs = logsData.hits.hits;
    const errorLogs = logs.filter(log => 
      log._source && log._source.level === 'error'
    );
    
    analysis.findings.push({
      type: 'log_analysis',
      summary: `Analyzed ${logs.length} log entries, found ${errorLogs.length} errors`,
      recent_errors: errorLogs.slice(0, 3).map(log => ({
        timestamp: log._source['@timestamp'],
        message: log._source.message,
        level: log._source.level
      }))
    });
  }

  // Generate recommendations based on question keywords
  const questionLower = question.toLowerCase();
  if (questionLower.includes('error') || questionLower.includes('fail')) {
    analysis.recommendations = [
      'Check error logs for specific failure patterns',
      'Monitor error rate metrics over time',
      'Verify service health endpoints'
    ];
  } else if (questionLower.includes('performance') || questionLower.includes('slow')) {
    analysis.recommendations = [
      'Review response time metrics',
      'Check resource utilization (CPU, memory)',
      'Analyze database query performance'
    ];
  } else if (questionLower.includes('traffic') || questionLower.includes('load')) {
    analysis.recommendations = [
      'Monitor request rate metrics',
      'Check concurrent user metrics',
      'Review capacity planning metrics'
    ];
  } else {
    analysis.recommendations = [
      'Review overall system health metrics',
      'Check recent log entries for anomalies',
      'Monitor key business metrics'
    ];
  }

  return analysis;
}

// Main endpoint
app.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    console.log(`Received question: ${question}`);

    // Gather data from observability tools
    const [prometheusData, logsData] = await Promise.all([
      query_prometheus('up'), // Basic health check query
      search_logs(question.includes('error') ? 'level:error' : '*')
    ]);

    // Generate deterministic analysis
    const analysis = generateFallbackAnalysis(question, prometheusData, logsData);

    res.json({
      success: true,
      analysis,
      data_sources: {
        prometheus_available: prometheusData.status !== 'error',
        elasticsearch_available: !logsData.error,
        llm_available: false // No real LLM integration for this assignment
      }
    });

  } catch (error) {
    console.error('Error processing request:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      prometheus: PROMETHEUS_URL,
      elasticsearch: ELASTICSEARCH_URL
    }
  });
});

// Metrics catalog endpoint
app.get('/metrics-catalog', (req, res) => {
  res.json(get_metric_catalog());
});

app.listen(PORT, () => {
  console.log(`AI Observer service running on port ${PORT}`);
  console.log(`Prometheus URL: ${PROMETHEUS_URL}`);
  console.log(`Elasticsearch URL: ${ELASTICSEARCH_URL}`);
});