import { z } from 'zod';
import { ScreenshotCapturer } from '../screenshots/capturer.js';

export const captureCodeSnippetSchema = z.object({
  file_path: z.string().describe('Path to code file'),
  line_start: z.number().optional().describe('Starting line number'),
  line_end: z.number().optional().describe('Ending line number'),
  theme: z.string().default('github-dark').describe('Code theme (github-dark, monokai, dracula, etc.)'),
  show_line_numbers: z.boolean().default(true).describe('Show line numbers'),
  output_path: z.string().optional().describe('Where to save the screenshot'),
});

export type CaptureCodeSnippetInput = z.infer<typeof captureCodeSnippetSchema>;

export async function captureCodeSnippet(input: CaptureCodeSnippetInput) {
  const capturer = new ScreenshotCapturer();

  const result = await capturer.captureCodeSnippet(
    input.file_path,
    input.output_path,
    {
      lineStart: input.line_start,
      lineEnd: input.line_end,
      theme: input.theme,
      showLineNumbers: input.show_line_numbers,
    }
  );

  return {
    success: true,
    path: result.path,
    width: result.width,
    height: result.height,
    size: result.size,
  };
}
