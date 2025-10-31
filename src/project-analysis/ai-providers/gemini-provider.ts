import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../../utils/logger.js';
import type { AIProvider } from './base-provider.js';

export class GeminiProvider implements AIProvider {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(apiKey: string, modelName: string = 'gemini-pro') {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: modelName });
  }

  async generateContent(prompt: string): Promise<string> {
    logger.info('Generating content with Google Gemini');

    try {
      const systemPrompt = 'You are a professional LinkedIn content creator. Generate engaging posts that are concise, authentic, and value-driven.\n\n';
      const fullPrompt = systemPrompt + prompt;

      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      const content = response.text();

      logger.debug('Content generated successfully', { length: content.length });

      return content.trim();
    } catch (error) {
      logger.error('Gemini API error', error as Error);
      throw new Error(`Failed to generate content: ${(error as Error).message}`);
    }
  }
}
