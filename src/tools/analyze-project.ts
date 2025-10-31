import { z } from 'zod';
import { ContextBuilder } from '../project-analysis/context-builder.js';
import { ContentGenerator } from '../project-analysis/content-generator.js';
import { ScreenshotCapturer } from '../screenshots/capturer.js';
import { logger } from '../utils/logger.js';
import { join } from 'path';

export const analyzeProjectSchema = z.object({
  project_path: z.string().optional().describe('Path to project directory. Defaults to current directory.'),
  include_commits: z.boolean().default(true).describe('Include git commit history'),
  commit_count: z.number().default(5).describe('Number of recent commits to analyze'),
  tone: z.enum(['professional', 'casual', 'technical', 'enthusiastic']).default('professional').describe('Tone of generated content'),
  length: z.enum(['short', 'medium', 'long']).default('medium').describe('Length of generated content'),
  capture_screenshots: z.boolean().default(false).describe('Capture project screenshots'),
  screenshot_config: z.object({
    include_demo: z.boolean().optional().describe('Capture demo screenshots'),
    localhost_url: z.string().optional().describe('Localhost URL for demo'),
    pages_to_demo: z.array(z.string()).optional().describe('Pages/routes to capture'),
  }).optional(),
});

export type AnalyzeProjectInput = z.infer<typeof analyzeProjectSchema>;

export interface AnalyzeProjectResult {
  request_id: string;
  project_name: string;
  description: string;
  tech_stack: string[];
  features: string[];
  git_activity?: string;
  generated_content: string;
  character_count: number;
  screenshots?: string[];
  context: string;
}

export async function analyzeProject(input: AnalyzeProjectInput): Promise<AnalyzeProjectResult> {
  const projectPath = input.project_path || process.cwd();
  const requestId = `analyze-${Date.now()}`;

  logger.info('Analyzing project', { projectPath, requestId });

  // Build project context
  const contextBuilder = new ContextBuilder();
  const context = await contextBuilder.buildContext(
    projectPath,
    input.include_commits,
    input.commit_count
  );

  // Capture screenshots if requested
  let screenshots: string[] = [];
  if (input.capture_screenshots && input.screenshot_config) {
    const capturer = new ScreenshotCapturer();

    if (input.screenshot_config.include_demo && input.screenshot_config.localhost_url) {
      const pages = input.screenshot_config.pages_to_demo || ['/'];
      const results = await capturer.captureProjectDemo(
        input.screenshot_config.localhost_url,
        pages
      );
      screenshots = results.map(r => r.path);
    }
  }

  // Generate content
  const generator = new ContentGenerator();
  const formattedContext = contextBuilder.formatContext(context);
  
  const generatedContent = await generator.generatePost({
    tone: input.tone,
    length: input.length,
    context: formattedContext,
    includeHashtags: true,
  });

  logger.info('Project analysis complete', {
    requestId,
    contentLength: generatedContent.length,
    screenshotCount: screenshots.length,
  });

  return {
    request_id: requestId,
    project_name: context.name,
    description: context.description,
    tech_stack: context.techStack,
    features: context.features,
    git_activity: context.gitActivity,
    generated_content: generatedContent,
    character_count: generatedContent.length,
    screenshots,
    context: formattedContext,
  };
}
