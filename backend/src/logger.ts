import { Client } from '@elastic/elasticsearch';

interface LogEntry {
  timestamp: string;
  level: string;
  service: string;
  event: string;
  method?: string;
  route?: string;
  status_code?: number;
  duration_ms?: number;
  user_id?: number;
  cart_id?: number;
  checkout_id?: number;
  payment_status?: string;
  error_message?: string;
  [key: string]: any;
}

class Logger {
  private esClient: Client | null = null;

  constructor() {
    // Initialize Elasticsearch client if available
    try {
      const esUrl = process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200';
      this.esClient = new Client({ node: esUrl });
    } catch (error) {
      console.error('Failed to initialize Elasticsearch client:', error);
    }
  }

  private formatTimestamp(): string {
    return new Date().toISOString();
  }

  private sanitizeLogEntry(logEntry: LogEntry): LogEntry {
    const sanitized = { ...logEntry };
    
    // Remove sensitive data
    const sensitiveFields = ['password', 'jwt', 'token', 'card_number', 'cvv', 'card_cvv'];
    Object.keys(sanitized).forEach(key => {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }

  private async sendToElasticsearch(logEntry: LogEntry): Promise<void> {
    if (!this.esClient) return;
    
    try {
      await this.esClient.index({
        index: 'ecommerce-logs',
        body: logEntry
      });
    } catch (error) {
      // Don't log ES errors to avoid infinite loops
      console.error('Failed to send log to Elasticsearch:', error);
    }
  }

  private log(level: string, event: string, data: Partial<LogEntry> = {}): void {
    const logEntry: LogEntry = {
      timestamp: this.formatTimestamp(),
      level,
      service: 'backend',
      event,
      ...data
    };

    // Remove undefined values to keep logs clean
    Object.keys(logEntry).forEach(key => {
      if (logEntry[key] === undefined) {
        delete logEntry[key];
      }
    });

    // Sanitize sensitive data
    const sanitizedEntry = this.sanitizeLogEntry(logEntry);

    // Always log to stdout (preserve existing functionality)
    console.log(JSON.stringify(sanitizedEntry));

    // Also send to Elasticsearch asynchronously
    this.sendToElasticsearch(sanitizedEntry).catch(() => {
      // Silently fail - we don't want logging failures to break the app
    });
  }

  info(event: string, data?: Partial<LogEntry>): void {
    this.log('info', event, data);
  }

  error(event: string, data?: Partial<LogEntry>): void {
    this.log('error', event, data);
  }

  warn(event: string, data?: Partial<LogEntry>): void {
    this.log('warn', event, data);
  }

  debug(event: string, data?: Partial<LogEntry>): void {
    this.log('debug', event, data);
  }
}

export const logger = new Logger();