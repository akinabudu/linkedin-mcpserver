import { z } from 'zod';
import { LinkedInAuth } from '../linkedin/auth.js';
import { LinkedInClient } from '../linkedin/client.js';
import { LinkedInPosts } from '../linkedin/posts.js';
import { LinkedInMedia } from '../linkedin/media.js';
import { logger } from '../utils/logger.js';
import { ScreenshotCapturer } from '../screenshots/capturer.js';

export const createLinkedInPostSchema = z.object({
  content: z.string().min(1).max(3000).describe('Post content text'),
  visibility: z.enum(['PUBLIC', 'CONNECTIONS']).default('PUBLIC').describe('Post visibility'),
  media_urls: z.array(z.string()).optional().describe('Array of image URLs or local file paths'),
  link_url: z.string().optional().describe('URL to attach to the post'),
  link_title: z.string().optional().describe('Title for the linked article'),
  link_description: z.string().optional().describe('Description for the linked article'),
  require_approval: z.boolean().default(true).describe('Require confirmation before posting'),
  include_screenshots: z.boolean().default(false).describe('Capture and attach screenshots'),
  screenshot_sources: z.array(z.object({
    type: z.enum(['url', 'file', 'code']),
    source: z.string(),
    options: z.record(z.any()).optional(),
  })).optional(),
});

export type CreateLinkedInPostInput = z.infer<typeof createLinkedInPostSchema>;

export interface CreateLinkedInPostResult {
  success: boolean;
  post_id?: string;
  post_url?: string;
  preview_id?: string;
  message: string;
  requires_approval?: boolean;
}

// Store pending posts for approval
const pendingPosts = new Map<string, {
  input: CreateLinkedInPostInput;
  mediaAssets: string[];
  createdAt: Date;
}>();

export async function createLinkedInPost(input: CreateLinkedInPostInput): Promise<CreateLinkedInPostResult> {
  logger.info('Creating LinkedIn post', {
    contentLength: input.content.length,
    visibility: input.visibility,
    requireApproval: input.require_approval,
  });

  // Prepare media
  let mediaAssets: string[] = [];
  
  if (input.include_screenshots && input.screenshot_sources) {
    const capturer = new ScreenshotCapturer();
    const screenshotPaths: string[] = [];

    for (const source of input.screenshot_sources) {
      if (source.type === 'url') {
        const result = await capturer.capture('url', source.source);
        screenshotPaths.push(result.path);
      } else if (source.type === 'file') {
        screenshotPaths.push(source.source);
      } else if (source.type === 'code') {
        const result = await capturer.captureCodeSnippet(source.source, undefined, source.options);
        screenshotPaths.push(result.path);
      }
    }

    input.media_urls = [...(input.media_urls || []), ...screenshotPaths];
  }

  if (input.media_urls && input.media_urls.length > 0) {
    const auth = new LinkedInAuth();
    const client = new LinkedInClient(auth);
    const mediaService = new LinkedInMedia(client);

    logger.info('Uploading media to LinkedIn', { count: input.media_urls.length });
    mediaAssets = await mediaService.uploadImages(input.media_urls);
  }

  // If approval required, store and return preview
  if (input.require_approval) {
    const previewId = `preview-${Date.now()}`;
    pendingPosts.set(previewId, {
      input,
      mediaAssets,
      createdAt: new Date(),
    });

    // Auto-expire after 5 minutes
    setTimeout(() => {
      if (pendingPosts.has(previewId)) {
        pendingPosts.delete(previewId);
        logger.info('Preview expired', { previewId });
      }
    }, 5 * 60 * 1000);

    logger.info('Post preview created', { previewId });

    return {
      success: true,
      preview_id: previewId,
      message: `Post preview created with ID: ${previewId}. Use confirm_post to publish or reject.`,
      requires_approval: true,
    };
  }

  // Post directly without approval
  return await publishPost(input, mediaAssets);
}

async function publishPost(
  input: CreateLinkedInPostInput,
  mediaAssets: string[]
): Promise<CreateLinkedInPostResult> {
  const auth = new LinkedInAuth();
  const client = new LinkedInClient(auth);
  const postsService = new LinkedInPosts(client);

  const createRequest: any = {
    content: input.content,
    visibility: input.visibility,
    mediaUrns: mediaAssets.length > 0 ? mediaAssets : undefined,
  };

  if (input.link_url) {
    createRequest.articleLink = {
      url: input.link_url,
      title: input.link_title,
      description: input.link_description,
    };
  }

  const post = await postsService.createPost(createRequest);

  logger.info('LinkedIn post created successfully', {
    postId: post.id,
    url: post.url,
  });

  return {
    success: true,
    post_id: post.id,
    post_url: post.url,
    message: 'Post published successfully!',
  };
}

export { pendingPosts, publishPost };
