import { z } from 'zod';
import { pendingPosts } from './create-post.js';

export const previewPostSchema = z.object({
  request_id: z.string().optional().describe('Preview ID if viewing existing preview'),
  content: z.string().optional().describe('Content to preview'),
  visibility: z.enum(['PUBLIC', 'CONNECTIONS']).optional(),
  media_count: z.number().optional(),
});

export type PreviewPostInput = z.infer<typeof previewPostSchema>;

export interface PreviewPostResult {
  request_id?: string;
  content: string;
  character_count: number;
  visibility: string;
  media_count: number;
  hashtags: string[];
  estimated_reach: string;
  expires_at?: string;
  status: string;
}

export async function previewPost(input: PreviewPostInput): Promise<PreviewPostResult> {
  if (input.request_id) {
    const pending = pendingPosts.get(input.request_id);
    
    if (!pending) {
      return {
        content: '',
        character_count: 0,
        visibility: '',
        media_count: 0,
        hashtags: [],
        estimated_reach: '',
        status: 'Preview not found or expired',
      };
    }

    const hashtags = extractHashtags(pending.input.content);
    const expiresAt = new Date(pending.createdAt.getTime() + 5 * 60 * 1000);

    return {
      request_id: input.request_id,
      content: pending.input.content,
      character_count: pending.input.content.length,
      visibility: pending.input.visibility,
      media_count: pending.mediaAssets.length,
      hashtags,
      estimated_reach: estimateReach(pending.input.visibility, hashtags.length),
      expires_at: expiresAt.toISOString(),
      status: 'Pending approval',
    };
  }

  if (!input.content) {
    return {
      content: '',
      character_count: 0,
      visibility: '',
      media_count: 0,
      hashtags: [],
      estimated_reach: '',
      status: 'No content provided',
    };
  }

  const hashtags = extractHashtags(input.content);

  return {
    content: input.content,
    character_count: input.content.length,
    visibility: input.visibility || 'PUBLIC',
    media_count: input.media_count || 0,
    hashtags,
    estimated_reach: estimateReach(input.visibility || 'PUBLIC', hashtags.length),
    status: 'Preview',
  };
}

function extractHashtags(content: string): string[] {
  const hashtagRegex = /#\w+/g;
  const matches = content.match(hashtagRegex);
  return matches || [];
}

function estimateReach(visibility: string, hashtagCount: number): string {
  if (visibility === 'CONNECTIONS') {
    return 'Your connections only';
  }

  if (hashtagCount > 3) {
    return 'High (Public with multiple hashtags)';
  } else if (hashtagCount > 0) {
    return 'Medium (Public with hashtags)';
  } else {
    return 'Low-Medium (Public, no hashtags)';
  }
}
