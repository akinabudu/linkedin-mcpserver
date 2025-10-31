import { z } from 'zod';
import { pendingPosts, publishPost } from './create-post.js';
import { logger } from '../utils/logger.js';

export const confirmPostSchema = z.object({
  request_id: z.string().describe('Preview request ID from create_linkedin_post'),
  approved: z.boolean().describe('Whether to approve and publish the post'),
  edited_content: z.string().optional().describe('Modified content if user wants to edit before posting'),
});

export type ConfirmPostInput = z.infer<typeof confirmPostSchema>;

export interface ConfirmPostResult {
  success: boolean;
  post_id?: string;
  post_url?: string;
  message: string;
}

export async function confirmPost(input: ConfirmPostInput): Promise<ConfirmPostResult> {
  logger.info('Confirming post', { requestId: input.request_id, approved: input.approved });

  const pending = pendingPosts.get(input.request_id);

  if (!pending) {
    return {
      success: false,
      message: `No pending post found with ID: ${input.request_id}. It may have expired.`,
    };
  }

  // Remove from pending regardless of approval
  pendingPosts.delete(input.request_id);

  if (!input.approved) {
    logger.info('Post rejected by user', { requestId: input.request_id });
    return {
      success: true,
      message: 'Post rejected and discarded.',
    };
  }

  // Apply edited content if provided
  if (input.edited_content) {
    pending.input.content = input.edited_content;
  }

  // Publish the post
  const result = await publishPost(pending.input, pending.mediaAssets);

  return result;
}
