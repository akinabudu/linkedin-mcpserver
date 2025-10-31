import { z } from 'zod';
import { ScreenshotCapturer } from '../screenshots/capturer.js';
import { logger } from '../utils/logger.js';

export const captureScreenshotSchema = z.object({
  source_type: z.enum(['url', 'localhost']).describe('Type of source to capture'),
  source: z.string().describe('URL or path to capture'),
  output_path: z.string().optional().describe('Where to save the screenshot'),
  viewport_width: z.number().default(1920).describe('Viewport width'),
  viewport_height: z.number().default(1080).describe('Viewport height'),
  full_page: z.boolean().default(false).describe('Capture full scrolling page'),
  delay_ms: z.number().default(0).describe('Delay before capturing in milliseconds'),
  element_selector: z.string().optional().describe('CSS selector of specific element to capture'),
});

export type CaptureScreenshotInput = z.infer<typeof captureScreenshotSchema>;

export async function captureScreenshot(input: CaptureScreenshotInput) {
  logger.info('Capturing screenshot', {
    sourceType: input.source_type,
    source: input.source,
  });

  const capturer = new ScreenshotCapturer();

  const result = await capturer.capture(
    input.source_type,
    input.source,
    input.output_path,
    {
      viewport: {
        width: input.viewport_width,
        height: input.viewport_height,
      },
      fullPage: input.full_page,
      delay: input.delay_ms,
      elementSelector: input.element_selector,
    }
  );

  logger.info('Screenshot captured', { path: result.path });

  return {
    success: true,
    path: result.path,
    width: result.width,
    height: result.height,
    size: result.size,
    size_mb: (result.size / (1024 * 1024)).toFixed(2),
  };
}
