import fs from 'fs';
import path from 'path';


export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG'
}

export class Logger {
  private serviceName: string;
  private logStream: fs.WriteStream | null = null;

  constructor(serviceName: string) {
    this.serviceName = serviceName.toUpperCase();
    try {
      const logDir = path.resolve(process.cwd(), 'logs');
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      this.logStream = fs.createWriteStream(path.join(logDir, 'combined.log'), { flags: 'a' });
    } catch (err) {
      console.error('Failed to initialize file log stream in Logger:', err);
    }
  }

  private formatMessage(level: LogLevel, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${this.serviceName}] [${level}] ${message}`;
  }

  private write(level: LogLevel, message: string, ...args: any[]) {
    let formattedMessage = this.formatMessage(level, message);
    if (args.length > 0) {
      formattedMessage += ' ' + args.map(arg => {
        if (arg instanceof Error) {
          return arg.stack || arg.message;
        }
        return typeof arg === 'object' ? JSON.stringify(arg) : arg;
      }).join(' ');
    }
    
    // Write to combined log file
    if (this.logStream) {
      this.logStream.write(formattedMessage + '\n');
    }

    // Colorize service name console prefix
    let colorPrefix = '';
    const resetColor = '\x1b[0m';
    switch (level) {
      case LogLevel.INFO:
        colorPrefix = '\x1b[32m'; // Green
        break;
      case LogLevel.WARN:
        colorPrefix = '\x1b[33m'; // Yellow
        break;
      case LogLevel.ERROR:
        colorPrefix = '\x1b[31m'; // Red
        break;
      case LogLevel.DEBUG:
        colorPrefix = '\x1b[36m'; // Cyan
        break;
    }

    // Determine console command based on level
    const consoleMsg = `${colorPrefix}[${this.serviceName}]${resetColor} [${level}] ${message}`;
    if (level === LogLevel.ERROR) {
      if (args.length > 0) {
        console.error(consoleMsg, ...args);
      } else {
        console.error(consoleMsg);
      }
    } else if (level === LogLevel.WARN) {
      if (args.length > 0) {
        console.warn(consoleMsg, ...args);
      } else {
        console.warn(consoleMsg);
      }
    } else {
      if (args.length > 0) {
        console.log(consoleMsg, ...args);
      } else {
        console.log(consoleMsg);
      }
    }
  }

  info(message: string, ...args: any[]) {
    this.write(LogLevel.INFO, message, ...args);
  }

  warn(message: string, ...args: any[]) {
    this.write(LogLevel.WARN, message, ...args);
  }

  error(message: string, ...args: any[]) {
    this.write(LogLevel.ERROR, message, ...args);
  }

  debug(message: string, ...args: any[]) {
    this.write(LogLevel.DEBUG, message, ...args);
  }
}

// Express request logging middleware
export const createRequestLogger = (logger: Logger) => {
  return (req: any, res: any, next: any) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const msg = `${req.method} ${req.originalUrl || req.url} - Status ${res.statusCode} (${duration}ms)`;
      if (res.statusCode >= 500) {
        logger.error(msg);
      } else if (res.statusCode >= 400) {
        logger.warn(msg);
      } else {
        logger.info(msg);
      }
    });
    next();
  };
};
