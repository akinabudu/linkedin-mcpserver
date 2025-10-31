import OpenAI from 'openai';
import { logger } from '../../utils/logger.js';
import type { AIProvider, GenerateContentOptions } from './base-provider.js';

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;

  constructor(apiKey: string, private model: string = 'gpt-4') {
    this.client = new OpenAI({ apiKey });
  }

  async generateContent(prompt: string): Promise<string> {
    logger.info('Generating content with OpenAI', { model: this.model });

    try {
      const response = await this.client.chat.completions.create({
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
      });

      const content = response.choices[0]?.message?.content || '';
      logger.debug('Content generated successfully', { length: content.length });

      return content.trim();
    } catch (error) {
      logger.error('OpenAI API error', error as Error);
      throw new Error(`Failed to generate content: ${(error as Error).message}`);
    }
  }
}
