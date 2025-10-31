import { z } from 'zod';
import { LinkedInAuth } from '../linkedin/auth.js';
import { LinkedInClient } from '../linkedin/client.js';
import { LinkedInPosts } from '../linkedin/posts.js';

export const getAnalyticsSchema = z.object({
  post_id: z.string().describe('LinkedIn post ID or URL'),
});

export type GetAnalyticsInput = z.infer<typeof getAnalyticsSchema>;

export async function getAnalytics(input: GetAnalyticsInput) {
  const auth = new LinkedInAuth();
  const client = new LinkedInClient(auth);
  const postsService = new LinkedInPosts(client);

  // Extract post ID from URL if needed
  let postId = input.post_id;
  if (postId.startsWith('http')) {
    const match = postId.match(/urn:li:share:\d+/);
    if (match) {
      postId = match[0];
    }
  }

  const analytics = await postsService.getPostAnalytics(postId);

  return {
    success: true,
    post_id: postId,
    analytics: {
      likes: analytics.likes,
      comments: analytics.comments,
      shares: analytics.shares,
      impressions: analytics.impressions,
      total_engagement: analytics.likes + analytics.comments + analytics.shares,
    },
  };
}
