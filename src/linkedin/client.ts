import { LinkedInAuth } from './auth.js';
import { logger } from '../utils/logger.js';
import { AuthenticationError, NetworkError, RateLimitError } from '../utils/error-handler.js';
import type { LinkedInProfile } from './types.js';

const LINKEDIN_API_BASE = 'https://api.linkedin.com/v2';

export class LinkedInClient {
  constructor(private auth: LinkedInAuth) {}

  /**
   * Make authenticated API request
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const accessToken = await this.auth.getAccessToken();
    const url = `${LINKEDIN_API_BASE}${endpoint}`;

    logger.debug('LinkedIn API request', { endpoint, method: options.method || 'GET' });

    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        ...options.headers,
      },
    });

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = parseInt(response.headers.get('Retry-After') || '60');
      throw new RateLimitError('LinkedIn API rate limit exceeded', retryAfter);
    }

    // Handle authentication errors
    if (response.status === 401) {
      throw new AuthenticationError('LinkedIn authentication failed');
    }

    // Handle network errors
    if (!response.ok) {
      const errorText = await response.text();
      logger.error('LinkedIn API error', undefined, {
        status: response.status,
        error: errorText,
      });
      throw new NetworkError(`LinkedIn API error: ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  /**
   * Get authenticated user's profile
   */
  async getProfile(): Promise<LinkedInProfile> {
    logger.info('Fetching LinkedIn profile');

    const profile = await this.request<any>('/me?projection=(id,firstName,lastName,profilePicture(displayImage~:playableStreams))');

    return {
      id: profile.id,
      firstName: profile.firstName?.localized?.en_US || '',
      lastName: profile.lastName?.localized?.en_US || '',
      profilePicture: profile.profilePicture?.['displayImage~']?.elements?.[0]?.identifiers?.[0]?.identifier,
    };
  }

  /**
   * Get user's person URN
   */
  async getPersonUrn(): Promise<string> {
    const profile = await this.getProfile();
    return `urn:li:person:${profile.id}`;
  }
}
