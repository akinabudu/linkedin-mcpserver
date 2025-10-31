import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { AuthenticationError } from '../utils/error-handler.js';
import type { TokenResponse } from './types.js';

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';

export class LinkedInAuth {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor() {
    this.accessToken = config.linkedin.accessToken || null;
    this.refreshToken = config.linkedin.refreshToken || null;
  }

  /**
   * Generate OAuth authorization URL
   */
  getAuthorizationUrl(state: string = Math.random().toString(36).substring(7)): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: config.linkedin.clientId,
      redirect_uri: config.linkedin.redirectUri,
      state,
      scope: 'w_member_social r_liteprofile r_organization_social',
    });

    return `${LINKEDIN_AUTH_URL}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string): Promise<TokenResponse> {
    logger.info('Exchanging authorization code for access token');

    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.linkedin.redirectUri,
      client_id: config.linkedin.clientId,
      client_secret: config.linkedin.clientSecret,
    });

    const response = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Failed to exchange code for token', undefined, { error });
      throw new AuthenticationError('Failed to obtain access token');
    }

    const data = await response.json() as TokenResponse;
    this.setTokens(data);
    
    return data;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(): Promise<TokenResponse> {
    if (!this.refreshToken) {
      throw new AuthenticationError('No refresh token available');
    }

    logger.info('Refreshing access token');

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken,
      client_id: config.linkedin.clientId,
      client_secret: config.linkedin.clientSecret,
    });

    const response = await fetch(LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Failed to refresh token', undefined, { error });
      throw new AuthenticationError('Failed to refresh access token');
    }

    const data = await response.json() as TokenResponse;
    this.setTokens(data);
    
    return data;
  }

  /**
   * Get current access token, refreshing if necessary
   */
  async getAccessToken(): Promise<string> {
    if (!this.accessToken) {
      throw new AuthenticationError('No access token available. Please authenticate first.');
    }

    // Check if token is expired or about to expire (within 5 minutes)
    if (this.tokenExpiry && this.tokenExpiry.getTime() - Date.now() < 5 * 60 * 1000) {
      logger.info('Access token expired or expiring soon, refreshing');
      await this.refreshAccessToken();
    }

    return this.accessToken;
  }

  /**
   * Set tokens and expiry
   */
  private setTokens(tokenResponse: TokenResponse) {
    this.accessToken = tokenResponse.access_token;
    
    if (tokenResponse.refresh_token) {
      this.refreshToken = tokenResponse.refresh_token;
    }

    // Set expiry (with a small buffer)
    const expirySeconds = tokenResponse.expires_in || 3600;
    this.tokenExpiry = new Date(Date.now() + (expirySeconds - 60) * 1000);

    logger.info('Tokens updated successfully', {
      expiresAt: this.tokenExpiry.toISOString(),
    });
  }

  /**
   * Check if authenticated
   */
  isAuthenticated(): boolean {
    return this.accessToken !== null;
  }
}
