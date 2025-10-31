import { createAIProvider } from './ai-providers/provider-factory.js';
import { logger } from '../utils/logger.js';
import type { GenerateContentOptions } from './ai-providers/base-provider.js';

export class ContentGenerator {
  private aiProvider = createAIProvider();

  /**
   * Generate LinkedIn post content
   */
  async generatePost(options: GenerateContentOptions): Promise<string> {
    const { tone, length, context, includeHashtags = true } = options;

    logger.info('Generating LinkedIn post', { tone, length });

    const prompt = this.buildPrompt(tone, length, context, includeHashtags);
    const content = await this.aiProvider.generateContent(prompt);

    // Ensure content is within LinkedIn's character limit (3000)
    if (content.length > 3000) {
      logger.warn('Generated content exceeds LinkedIn limit, truncating');
      return content.substring(0, 2997) + '...';
    }

    return content;
  }

  /**
   * Build prompt for AI
   */
  private buildPrompt(
    tone: string,
    length: string,
    context: string,
    includeHashtags: boolean
  ): string {
    const toneDescriptions = {
      professional: 'professional and polished, suitable for corporate audiences',
      casual: 'conversational and friendly, approachable',
      technical: 'detailed and technical, for developer audiences',
      enthusiastic: 'energetic and passionate, showing excitement',
    };

    const lengthGuidelines = {
      short: '100-200 words, concise and punchy',
      medium: '200-400 words, balanced detail',
      long: '400-600 words, comprehensive and detailed',
    };

    return `Create a LinkedIn post with the following specifications:

TONE: ${toneDescriptions[tone as keyof typeof toneDescriptions]}
LENGTH: ${lengthGuidelines[length as keyof typeof lengthGuidelines]}
${includeHashtags ? 'Include 3-5 relevant hashtags at the end' : 'Do not include hashtags'}

PROJECT CONTEXT:
${context}

Requirements:
- Start with a compelling hook
- Focus on value and insights
- Use line breaks for readability
- Be authentic and genuine
- End with a call-to-action or question to encourage engagement
- Keep within 3000 characters total

Generate the post now:`;
  }

  /**
   * Generate post for project announcement
   */
  async generateProjectAnnouncement(
    projectName: string,
    description: string,
    features: string[],
    techStack: string[],
    tone: 'professional' | 'casual' | 'technical' | 'enthusiastic' = 'professional'
  ): Promise<string> {
    const context = `
Project Name: ${projectName}
Description: ${description}
Key Features:
${features.map(f => `- ${f}`).join('\n')}
Tech Stack: ${techStack.join(', ')}

This is a project announcement post to share this new project with my network.
`;

    return this.generatePost({
      tone,
      length: 'medium',
      context,
      includeHashtags: true,
    });
  }

  /**
   * Generate post for project update
   */
  async generateProjectUpdate(
    projectName: string,
    updates: string[],
    tone: 'professional' | 'casual' | 'technical' | 'enthusiastic' = 'casual'
  ): Promise<string> {
    const context = `
Project: ${projectName}
Recent Updates:
${updates.map(u => `- ${u}`).join('\n')}

This is an update post to share recent progress and changes.
`;

    return this.generatePost({
      tone,
      length: 'short',
      context,
      includeHashtags: true,
    });
  }

  /**
   * Generate post for milestone celebration
   */
  async generateMilestonePost(
    projectName: string,
    milestone: string,
    details: string,
    tone: 'professional' | 'casual' | 'technical' | 'enthusiastic' = 'enthusiastic'
  ): Promise<string> {
    const context = `
Project: ${projectName}
Milestone Achieved: ${milestone}
Details: ${details}

This is a celebration post to share an important achievement or milestone.
`;

    return this.generatePost({
      tone,
      length: 'medium',
      context,
      includeHashtags: true,
    });
  }
}
