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
  private formatTimestamp(): string {
    return new Date().toISOString();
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

    console.log(JSON.stringify(logEntry));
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