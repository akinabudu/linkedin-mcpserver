import { logger } from '../../utils/logger.js';
import type { AIProvider } from './base-provider.js';

export class OpenRouterProvider implements AIProvider {
  constructor(
    private apiKey: string,
    private model: string = 'anthropic/claude-3-sonnet'
  ) {}

  async generateContent(prompt: string): Promise<string> {
    logger.info('Generating content with OpenRouter', { model: this.model });

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/linkedin-mcp-server',
          'X-Title': 'LinkedIn MCP Server',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'You are a professional LinkedIn content creator. Generate engaging posts that are concise, authentic, and value-driven.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenRouter API error: ${error}`);
      }

      const data: any = await response.json();
      const content = data.choices[0]?.message?.content || '';

      logger.debug('Content generated successfully', { length: content.length });

      return content.trim();
    } catch (error) {
      logger.error('OpenRouter API error', error as Error);
      throw new Error(`Failed to generate content: ${(error as Error).message}`);
    }
  }
}
