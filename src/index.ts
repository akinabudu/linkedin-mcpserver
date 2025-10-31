#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';

import { config } from './config.js';
import { logger } from './utils/logger.js';

// Import tool handlers
import { analyzeProject, analyzeProjectSchema } from './tools/analyze-project.js';
import { createLinkedInPost, createLinkedInPostSchema } from './tools/create-post.js';
import { confirmPost, confirmPostSchema } from './tools/confirm-post.js';
import { previewPost, previewPostSchema } from './tools/preview-post.js';
import { captureScreenshot, captureScreenshotSchema } from './tools/capture-screenshot.js';
import { captureDemo, captureDemoSchema } from './tools/capture-demo.js';
import { captureCodeSnippet, captureCodeSnippetSchema } from './tools/capture-code-snippet.js';
import { createCollage, createCollageSchema } from './tools/create-collage.js';
import { getProfile, getProfileSchema } from './tools/get-profile.js';
import { getAnalytics, getAnalyticsSchema } from './tools/get-analytics.js';

/**
 * LinkedIn MCP Server
 */
class LinkedInMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: config.mcp.name,
        version: config.mcp.version,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
    this.setupErrorHandling();
  }

  private setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.getTools(),
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      logger.info('Tool called', { name, args });

      try {
        switch (name) {
          case 'analyze_project':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await analyzeProject(analyzeProjectSchema.parse(args)), null, 2),
              }],
            };

          case 'create_linkedin_post':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await createLinkedInPost(createLinkedInPostSchema.parse(args)), null, 2),
              }],
            };

          case 'confirm_post':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await confirmPost(confirmPostSchema.parse(args)), null, 2),
              }],
            };

          case 'preview_post':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await previewPost(previewPostSchema.parse(args)), null, 2),
              }],
            };

          case 'capture_screenshot':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await captureScreenshot(captureScreenshotSchema.parse(args)), null, 2),
              }],
            };

          case 'capture_project_demo':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await captureDemo(captureDemoSchema.parse(args)), null, 2),
              }],
            };

          case 'capture_code_snippet':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await captureCodeSnippet(captureCodeSnippetSchema.parse(args)), null, 2),
              }],
            };

          case 'create_screenshot_collage':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await createCollage(createCollageSchema.parse(args)), null, 2),
              }],
            };

          case 'get_profile_info':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await getProfile(), null, 2),
              }],
            };

          case 'get_post_analytics':
            return {
              content: [{
                type: 'text',
                text: JSON.stringify(await getAnalytics(getAnalyticsSchema.parse(args)), null, 2),
              }],
            };

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        logger.error('Tool execution failed', error as Error, { tool: name });
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              success: false,
              error: (error as Error).message,
            }, null, 2),
          }],
          isError: true,
        };
      }
    });
  }

  private getTools(): Tool[] {
    return [
      {
        name: 'analyze_project',
        description: 'Analyze a project and generate LinkedIn post content with optional screenshots',
        inputSchema: {
          type: 'object',
          properties: {
            project_path: {
              type: 'string',
              description: 'Path to project directory. Defaults to current directory.',
            },
            include_commits: {
              type: 'boolean',
              description: 'Include git commit history',
              default: true,
            },
            commit_count: {
              type: 'number',
              description: 'Number of recent commits to analyze',
              default: 5,
            },
            tone: {
              type: 'string',
              enum: ['professional', 'casual', 'technical', 'enthusiastic'],
              description: 'Tone of generated content',
              default: 'professional',
            },
            length: {
              type: 'string',
              enum: ['short', 'medium', 'long'],
              description: 'Length of generated content',
              default: 'medium',
            },
            capture_screenshots: {
              type: 'boolean',
              description: 'Capture project screenshots',
              default: false,
            },
            screenshot_config: {
              type: 'object',
              properties: {
                include_demo: {
                  type: 'boolean',
                  description: 'Capture demo screenshots',
                },
                localhost_url: {
                  type: 'string',
                  description: 'Localhost URL for demo',
                },
                pages_to_demo: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Pages/routes to capture',
                },
              },
            },
          },
        },
      },
      {
        name: 'create_linkedin_post',
        description: 'Create and publish a LinkedIn post with optional media and approval workflow',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Post content text (max 3000 characters)',
            },
            visibility: {
              type: 'string',
              enum: ['PUBLIC', 'CONNECTIONS'],
              description: 'Post visibility',
              default: 'PUBLIC',
            },
            media_urls: {
              type: 'array',
              items: { type: 'string' },
              description: 'Array of image URLs or local file paths',
            },
            link_url: {
              type: 'string',
              description: 'URL to attach to the post',
            },
            link_title: {
              type: 'string',
              description: 'Title for the linked article',
            },
            link_description: {
              type: 'string',
              description: 'Description for the linked article',
            },
            require_approval: {
              type: 'boolean',
              description: 'Require confirmation before posting',
              default: true,
            },
            include_screenshots: {
              type: 'boolean',
              description: 'Capture and attach screenshots',
              default: false,
            },
            screenshot_sources: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    enum: ['url', 'file', 'code'],
                  },
                  source: {
                    type: 'string',
                  },
                  options: {
                    type: 'object',
                  },
                },
              },
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'confirm_post',
        description: 'Confirm or reject a pending LinkedIn post',
        inputSchema: {
          type: 'object',
          properties: {
            request_id: {
              type: 'string',
              description: 'Preview request ID from create_linkedin_post',
            },
            approved: {
              type: 'boolean',
              description: 'Whether to approve and publish the post',
            },
            edited_content: {
              type: 'string',
              description: 'Modified content if user wants to edit before posting',
            },
          },
          required: ['request_id', 'approved'],
        },
      },
      {
        name: 'preview_post',
        description: 'Preview how a post will look before publishing',
        inputSchema: {
          type: 'object',
          properties: {
            request_id: {
              type: 'string',
              description: 'Preview ID if viewing existing preview',
            },
            content: {
              type: 'string',
              description: 'Content to preview',
            },
            visibility: {
              type: 'string',
              enum: ['PUBLIC', 'CONNECTIONS'],
            },
            media_count: {
              type: 'number',
            },
          },
        },
      },
      {
        name: 'capture_screenshot',
        description: 'Capture screenshot from URL or localhost',
        inputSchema: {
          type: 'object',
          properties: {
            source_type: {
              type: 'string',
              enum: ['url', 'localhost'],
              description: 'Type of source to capture',
            },
            source: {
              type: 'string',
              description: 'URL or path to capture',
            },
            output_path: {
              type: 'string',
              description: 'Where to save the screenshot',
            },
            viewport_width: {
              type: 'number',
              description: 'Viewport width',
              default: 1920,
            },
            viewport_height: {
              type: 'number',
              description: 'Viewport height',
              default: 1080,
            },
            full_page: {
              type: 'boolean',
              description: 'Capture full scrolling page',
              default: false,
            },
            delay_ms: {
              type: 'number',
              description: 'Delay before capturing in milliseconds',
              default: 0,
            },
            element_selector: {
              type: 'string',
              description: 'CSS selector of specific element to capture',
            },
          },
          required: ['source_type', 'source'],
        },
      },
      {
        name: 'capture_project_demo',
        description: 'Capture screenshots of multiple pages from a project for demonstration',
        inputSchema: {
          type: 'object',
          properties: {
            project_url: {
              type: 'string',
              description: 'Base URL of the project',
            },
            pages_to_capture: {
              type: 'array',
              items: { type: 'string' },
              description: 'Array of page routes to capture',
              default: ['/'],
            },
            include_mobile_view: {
              type: 'boolean',
              description: 'Also capture mobile viewport',
              default: false,
            },
            create_collage: {
              type: 'boolean',
              description: 'Create a collage of all screenshots',
              default: false,
            },
          },
          required: ['project_url'],
        },
      },
      {
        name: 'capture_code_snippet',
        description: 'Capture beautifully formatted code screenshot',
        inputSchema: {
          type: 'object',
          properties: {
            file_path: {
              type: 'string',
              description: 'Path to code file',
            },
            line_start: {
              type: 'number',
              description: 'Starting line number',
            },
            line_end: {
              type: 'number',
              description: 'Ending line number',
            },
            theme: {
              type: 'string',
              description: 'Code theme (github-dark, monokai, dracula, etc.)',
              default: 'github-dark',
            },
            show_line_numbers: {
              type: 'boolean',
              description: 'Show line numbers',
              default: true,
            },
            output_path: {
              type: 'string',
              description: 'Where to save the screenshot',
            },
          },
          required: ['file_path'],
        },
      },
      {
        name: 'create_screenshot_collage',
        description: 'Combine multiple screenshots into one image',
        inputSchema: {
          type: 'object',
          properties: {
            screenshot_paths: {
              type: 'array',
              items: { type: 'string' },
              description: 'Array of image paths to combine',
              minItems: 2,
            },
            layout: {
              type: 'string',
              enum: ['grid', 'horizontal', 'vertical'],
              description: 'Collage layout',
              default: 'grid',
            },
            spacing: {
              type: 'number',
              description: 'Spacing between images in pixels',
              default: 10,
            },
            background_color: {
              type: 'string',
              description: 'Background color',
              default: '#ffffff',
            },
            output_path: {
              type: 'string',
              description: 'Where to save the collage',
            },
          },
          required: ['screenshot_paths'],
        },
      },
      {
        name: 'get_profile_info',
        description: 'Get LinkedIn profile information',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'get_post_analytics',
        description: 'Get engagement metrics for a LinkedIn post',
        inputSchema: {
          type: 'object',
          properties: {
            post_id: {
              type: 'string',
              description: 'LinkedIn post ID or URL',
            },
          },
          required: ['post_id'],
        },
      },
    ];
  }

  private setupErrorHandling() {
    this.server.onerror = (error) => {
      logger.error('MCP Server error', error);
    };

    process.on('SIGINT', async () => {
      logger.info('Shutting down LinkedIn MCP Server');
      await this.server.close();
      process.exit(0);
    });
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    logger.info('LinkedIn MCP Server started', {
      name: config.mcp.name,
      version: config.mcp.version,
    });
  }
}

// Start the server
const server = new LinkedInMCPServer();
server.start().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
