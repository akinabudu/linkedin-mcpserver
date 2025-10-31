export interface AIProvider {
  generateContent(prompt: string): Promise<string>;
}

export interface GenerateContentOptions {
  tone: 'professional' | 'casual' | 'technical' | 'enthusiastic';
  length: 'short' | 'medium' | 'long';
  context: string;
  includeHashtags?: boolean;
}
