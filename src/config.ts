import { config as dotenvConfig } from 'dotenv';
import { z } from 'zod';

dotenvConfig();

const configSchema = z.object({
  // LinkedIn API
  linkedin: z.object({
    clientId: z.string(),
    clientSecret: z.string(),
    redirectUri: z.string().url(),
    accessToken: z.string().optional(),
    refreshToken: z.string().optional(),
  }),
  
  // MCP Server
  mcp: z.object({
    name: z.string().default('linkedin-mcp-server'),
    version: z.string().default('1.0.0'),
  }),
  
  // AI Provider
  ai: z.object({
    provider: z.enum(['openai', 'gemini', 'openrouter']).default('openai'),
    openaiKey: z.string().optional(),
    geminiKey: z.string().optional(),
    openrouterKey: z.string().optional(),
    model: z.string().default('gpt-4'),
  }),
  
  // Screenshot
  screenshot: z.object({
    outputDir: z.string().default('./screenshots'),
    defaultWidth: z.number().default(1920),
    defaultHeight: z.number().default(1080),
    quality: z.number().min(1).max(100).default(90),
  }),
  
  // Development
  dev: z.object({
    serverPort: z.number().default(3000),
    serverStartCommand: z.string().default('bun run dev'),
  }),
});

export type Config = z.infer<typeof configSchema>;

function loadConfig(): Config {
  const rawConfig = {
    linkedin: {
      clientId: process.env.LINKEDIN_CLIENT_ID || '',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
      redirectUri: process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/callback',
      accessToken: process.env.LINKEDIN_ACCESS_TOKEN,
      refreshToken: process.env.LINKEDIN_REFRESH_TOKEN,
    },
    mcp: {
      name: process.env.MCP_SERVER_NAME || 'linkedin-mcp-server',
      version: process.env.MCP_SERVER_VERSION || '1.0.0',
    },
    ai: {
      provider: (process.env.AI_PROVIDER || 'openai') as 'openai' | 'gemini' | 'openrouter',
      openaiKey: process.env.OPENAI_API_KEY,
      geminiKey: process.env.GEMINI_API_KEY,
      openrouterKey: process.env.OPENROUTER_API_KEY,
      model: process.env.AI_MODEL || 'gpt-4',
    },
    screenshot: {
      outputDir: process.env.SCREENSHOT_OUTPUT_DIR || './screenshots',
      defaultWidth: parseInt(process.env.SCREENSHOT_DEFAULT_WIDTH || '1920'),
      defaultHeight: parseInt(process.env.SCREENSHOT_DEFAULT_HEIGHT || '1080'),
      quality: parseInt(process.env.SCREENSHOT_QUALITY || '90'),
    },
    dev: {
      serverPort: parseInt(process.env.DEV_SERVER_PORT || '3000'),
      serverStartCommand: process.env.DEV_SERVER_START_COMMAND || 'bun run dev',
    },
  };

  return configSchema.parse(rawConfig);
}

export const config = loadConfig();
