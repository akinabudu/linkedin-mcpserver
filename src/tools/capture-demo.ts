import { z } from 'zod';
import { ScreenshotCapturer } from '../screenshots/capturer.js';
import { logger } from '../utils/logger.js';

export const captureDemoSchema = z.object({
  project_url: z.string().describe('Base URL of the project'),
  pages_to_capture: z.array(z.string()).default(['/'] ).describe('Array of page routes to capture'),
  include_mobile_view: z.boolean().default(false).describe('Also capture mobile viewport'),
  create_collage: z.boolean().default(false).describe('Create a collage of all screenshots'),
});

export type CaptureDemoInput = z.infer<typeof captureDemoSchema>;

export async function captureDemo(input: CaptureDemoInput) {
  logger.info('Capturing project demo', {
    url: input.project_url,
    pageCount: input.pages_to_capture.length,
  });

  const capturer = new ScreenshotCapturer();
  const screenshots: string[] = [];

  // Capture desktop views
  const desktopResults = await capturer.captureProjectDemo(
    input.project_url,
    input.pages_to_capture
  );
  screenshots.push(...desktopResults.map(r => r.path));

  // Capture mobile views if requested
  if (input.include_mobile_view) {
    const mobileResults = await capturer.captureProjectDemo(
      input.project_url,
      input.pages_to_capture,
      undefined,
      {
        viewport: { width: 375, height: 667 },
      }
    );
    screenshots.push(...mobileResults.map(r => r.path));
  }

  // Create collage if requested
  let collagePath: string | undefined;
  if (input.create_collage && screenshots.length > 1) {
    const collageResult = await capturer.createCollage(screenshots);
    collagePath = collageResult.path;
  }

  logger.info('Demo capture complete', {
    screenshotCount: screenshots.length,
    hasCollage: !!collagePath,
  });

  return {
    success: true,
    screenshots,
    screenshot_count: screenshots.length,
    collage_path: collagePath,
  };
}
