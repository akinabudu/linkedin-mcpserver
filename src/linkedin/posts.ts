import { LinkedInClient } from './client.js';
import { logger } from '../utils/logger.js';
import { linkedInRateLimiter } from '../utils/rate-limiter.js';
import type { CreatePostRequest, LinkedInPost, LinkedInPostAnalytics } from './types.js';

export class LinkedInPosts {
  constructor(private client: LinkedInClient) {}

  /**
   * Create a LinkedIn post
   */
  async createPost(request: CreatePostRequest): Promise<LinkedInPost> {
    await linkedInRateLimiter.checkLimit('posts');

    logger.info('Creating LinkedIn post', {
      contentLength: request.content.length,
      visibility: request.visibility,
      hasMedia: !!request.mediaUrns?.length,
    });

    const personUrn = await (this.client as any).getPersonUrn();

    const postData: any = {
      author: personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: request.content,
          },
          shareMediaCategory: request.mediaUrns?.length ? 'IMAGE' : 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': request.visibility,
      },
    };

    // Add media if provided
    if (request.mediaUrns?.length) {
      postData.specificContent['com.linkedin.ugc.ShareContent'].media = request.mediaUrns.map(urn => ({
        status: 'READY',
        media: urn,
      }));
    }

    // Add article link if provided
    if (request.articleLink) {
      postData.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory = 'ARTICLE';
      postData.specificContent['com.linkedin.ugc.ShareContent'].media = [{
        status: 'READY',
        originalUrl: request.articleLink.url,
        title: { text: request.articleLink.title || '' },
        description: { text: request.articleLink.description || '' },
      }];
    }

    const response = await (this.client as any).request('/ugcPosts', {
      method: 'POST',
      body: JSON.stringify(postData),
    }) as any;

    logger.info('Post created successfully', { postId: response.id });

    return {
      id: response.id,
      author: personUrn,
      text: request.content,
      visibility: request.visibility,
      createdAt: new Date().toISOString(),
      url: `https://www.linkedin.com/feed/update/${response.id}`,
    };
  }

  /**
   * Get post analytics
   */
  async getPostAnalytics(postId: string): Promise<LinkedInPostAnalytics> {
    logger.info('Fetching post analytics', { postId });

    try {
      const stats = await (this.client as any).request(
        `/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${postId}`
      ) as any;

      const element = stats.elements?.[0];

      return {
        postId,
        likes: element?.totalShareStatistics?.likeCount || 0,
        comments: element?.totalShareStatistics?.commentCount || 0,
        shares: element?.totalShareStatistics?.shareCount || 0,
        impressions: element?.totalShareStatistics?.impressionCount,
      };
    } catch (error) {
      logger.warn('Failed to fetch analytics', { error: (error as Error).message });
      // Return zeros if analytics not available
      return {
        postId,
        likes: 0,
        comments: 0,
        shares: 0,
      };
    }
  }
}
