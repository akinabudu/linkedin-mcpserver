import { z } from 'zod';
import { ScreenshotCapturer } from '../screenshots/capturer.js';
import type { CollageOptions } from '../screenshots/types.js';

export const createCollageSchema = z.object({
  screenshot_paths: z.array(z.string()).min(2).describe('Array of image paths to combine'),
  layout: z.enum(['grid', 'horizontal', 'vertical']).default('grid').describe('Collage layout'),
  spacing: z.number().default(10).describe('Spacing between images in pixels'),
  background_color: z.string().default('#ffffff').describe('Background color'),
  output_path: z.string().optional().describe('Where to save the collage'),
});

export type CreateCollageInput = z.infer<typeof createCollageSchema>;

export async function createCollage(input: CreateCollageInput) {
  const capturer = new ScreenshotCapturer();

  const options: CollageOptions = {
    layout: input.layout,
    spacing: input.spacing,
    backgroundColor: input.background_color,
  };

  const result = await capturer.createCollage(
    input.screenshot_paths,
    input.output_path,
    options
  );

  return {
    success: true,
    path: result.path,
    width: result.width,
    height: result.height,
    size: result.size,
    image_count: input.screenshot_paths.length,
  };
}
