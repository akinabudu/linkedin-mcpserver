import { config } from '../../config.js';
import { OpenAIProvider } from './openai-provider.js';
import { GeminiProvider } from './gemini-provider.js';
import { OpenRouterProvider } from './openrouter-provider.js';
import type { AIProvider } from './base-provider.js';

export function createAIProvider(): AIProvider {
  const provider = config.ai.provider;
  const model = config.ai.model;

  switch (provider) {
    case 'openai':
      if (!config.ai.openaiKey) {
        throw new Error('OpenAI API key not configured');
      }
      return new OpenAIProvider(config.ai.openaiKey, model);

    case 'gemini':
      if (!config.ai.geminiKey) {
        throw new Error('Gemini API key not configured');
      }
      return new GeminiProvider(config.ai.geminiKey, model);

    case 'openrouter':
      if (!config.ai.openrouterKey) {
        throw new Error('OpenRouter API key not configured');
      }
      return new OpenRouterProvider(config.ai.openrouterKey, model);

    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
