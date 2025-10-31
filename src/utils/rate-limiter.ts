import { logger } from './logger.js';
import { RateLimitError } from './error-handler.js';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

interface RequestRecord {
  timestamp: number;
  count: number;
}

export class RateLimiter {
  private requests: Map<string, RequestRecord[]> = new Map();
  
  constructor(private config: RateLimitConfig) {}

  async checkLimit(key: string): Promise<void> {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Get existing requests for this key
    let records = this.requests.get(key) || [];
    
    // Filter out old requests
    records = records.filter(r => r.timestamp > windowStart);
    
    // Count requests in current window
    const requestCount = records.reduce((sum, r) => sum + r.count, 0);
    
    if (requestCount >= this.config.maxRequests) {
      const oldestRequest = records[0];
      const retryAfter = Math.ceil((oldestRequest.timestamp + this.config.windowMs - now) / 1000);
      
      logger.warn('Rate limit exceeded', { key, requestCount, retryAfter });
      throw new RateLimitError(`Rate limit exceeded. Retry after ${retryAfter} seconds`, retryAfter);
    }

    // Add new request
    records.push({ timestamp: now, count: 1 });
    this.requests.set(key, records);
  }

  reset(key: string) {
    this.requests.delete(key);
  }

  resetAll() {
    this.requests.clear();
  }
}

// LinkedIn rate limiter (100 requests per day for posts)
export const linkedInRateLimiter = new RateLimiter({
  maxRequests: 100,
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
});
