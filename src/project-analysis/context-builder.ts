import { FileReader } from './file-reader.js';
import { GitAnalyzer } from './git-analyzer.js';
import { logger } from '../utils/logger.js';

export interface ProjectContext {
  name: string;
  description: string;
  version?: string;
  techStack: string[];
  features: string[];
  recentChanges: string[];
  gitActivity?: string;
  contributors?: string[];
}

export class ContextBuilder {
  private fileReader = new FileReader();

  /**
   * Build comprehensive project context
   */
  async buildContext(
    projectPath: string,
    includeGit: boolean = true,
    commitCount: number = 5
  ): Promise<ProjectContext> {
    logger.info('Building project context', { projectPath, includeGit });

    // Read package.json
    const packageInfo = await this.fileReader.readPackageJson(projectPath);
    
    // Read README
    const readme = await this.fileReader.readReadme(projectPath);
    
    // Extract tech stack
    const techStack = packageInfo ? this.fileReader.extractTechStack(packageInfo) : [];

    // Extract features from README
    const features = readme ? this.extractFeatures(readme) : [];

    // Get git information
    let gitActivity: string | undefined;
    let contributors: string[] | undefined;
    let recentChanges: string[] = [];

    if (includeGit) {
      const gitAnalyzer = new GitAnalyzer(projectPath);
      const gitAnalysis = await gitAnalyzer.analyze(commitCount);
      
      if (gitAnalysis) {
        gitActivity = gitAnalysis.recentActivity;
        contributors = gitAnalysis.contributors;
        recentChanges = gitAnalysis.commits.map(c => c.message);
      }
    }

    return {
      name: packageInfo?.name || 'Project',
      description: packageInfo?.description || this.extractDescription(readme),
      version: packageInfo?.version,
      techStack,
      features,
      recentChanges,
      gitActivity,
      contributors,
    };
  }

  /**
   * Extract features from README
   */
  private extractFeatures(readme: string): string[] {
    const features: string[] = [];
    
    // Look for features section
    const featuresSectionMatch = readme.match(/##\s*Features?\s*\n([\s\S]*?)(?=\n##|\n\n#|$)/i);
    
    if (featuresSectionMatch) {
      const featuresText = featuresSectionMatch[1];
      const listItems = featuresText.match(/[-*]\s+(.+)/g);
      
      if (listItems) {
        features.push(...listItems.map(item => item.replace(/^[-*]\s+/, '').trim()));
      }
    }

    // Limit to top 10 features
    return features.slice(0, 10);
  }

  /**
   * Extract description from README
   */
  private extractDescription(readme: string | null): string {
    if (!readme) return '';

    // Try to get first paragraph after title
    const lines = readme.split('\n');
    let description = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Skip title lines
      if (line.startsWith('#')) continue;
      
      // Get first non-empty paragraph
      if (line.length > 0 && !line.startsWith('!') && !line.startsWith('[')) {
        description = line;
        break;
      }
    }

    return description.substring(0, 300);
  }

  /**
   * Format context as text
   */
  formatContext(context: ProjectContext): string {
    const parts: string[] = [];

    parts.push(`Project: ${context.name}`);
    
    if (context.description) {
      parts.push(`Description: ${context.description}`);
    }

    if (context.version) {
      parts.push(`Version: ${context.version}`);
    }

    if (context.techStack.length > 0) {
      parts.push(`Tech Stack: ${context.techStack.join(', ')}`);
    }

    if (context.features.length > 0) {
      parts.push(`\nKey Features:`);
      context.features.forEach(f => parts.push(`- ${f}`));
    }

    if (context.recentChanges.length > 0) {
      parts.push(`\nRecent Changes:`);
      context.recentChanges.slice(0, 5).forEach(c => parts.push(`- ${c}`));
    }

    if (context.gitActivity) {
      parts.push(`\nDevelopment Activity: ${context.gitActivity}`);
    }

    if (context.contributors && context.contributors.length > 0) {
      parts.push(`Contributors: ${context.contributors.join(', ')}`);
    }

    return parts.join('\n');
  }
}
