import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { logger } from '../utils/logger.js';

export interface ProjectInfo {
  name?: string;
  version?: string;
  description?: string;
  repository?: string;
  author?: string;
  license?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

export class FileReader {
  /**
   * Read and parse package.json
   */
  async readPackageJson(projectPath: string): Promise<ProjectInfo | null> {
    const packagePath = join(projectPath, 'package.json');
    
    if (!existsSync(packagePath)) {
      logger.debug('package.json not found', { projectPath });
      return null;
    }

    try {
      const content = await readFile(packagePath, 'utf-8');
      const pkg = JSON.parse(content);
      
      return {
        name: pkg.name,
        version: pkg.version,
        description: pkg.description,
        repository: typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url,
        author: typeof pkg.author === 'string' ? pkg.author : pkg.author?.name,
        license: pkg.license,
        dependencies: pkg.dependencies,
        devDependencies: pkg.devDependencies,
        scripts: pkg.scripts,
      };
    } catch (error) {
      logger.warn('Failed to read package.json', { error: (error as Error).message });
      return null;
    }
  }

  /**
   * Read README.md
   */
  async readReadme(projectPath: string): Promise<string | null> {
    const possibleNames = ['README.md', 'readme.md', 'README.MD', 'Readme.md'];
    
    for (const name of possibleNames) {
      const readmePath = join(projectPath, name);
      
      if (existsSync(readmePath)) {
        try {
          return await readFile(readmePath, 'utf-8');
        } catch (error) {
          logger.warn('Failed to read README', { error: (error as Error).message });
        }
      }
    }

    logger.debug('README not found', { projectPath });
    return null;
  }

  /**
   * Read CHANGELOG
   */
  async readChangelog(projectPath: string): Promise<string | null> {
    const possibleNames = ['CHANGELOG.md', 'changelog.md', 'CHANGELOG', 'HISTORY.md'];
    
    for (const name of possibleNames) {
      const changelogPath = join(projectPath, name);
      
      if (existsSync(changelogPath)) {
        try {
          return await readFile(changelogPath, 'utf-8');
        } catch (error) {
          logger.warn('Failed to read CHANGELOG', { error: (error as Error).message });
        }
      }
    }

    return null;
  }

  /**
   * Extract tech stack from dependencies
   */
  extractTechStack(projectInfo: ProjectInfo): string[] {
    const techStack: string[] = [];
    const allDeps = {
      ...projectInfo.dependencies,
      ...projectInfo.devDependencies,
    };

    const techMap: Record<string, string> = {
      'react': 'React',
      'vue': 'Vue.js',
      'angular': 'Angular',
      'svelte': 'Svelte',
      'next': 'Next.js',
      'nuxt': 'Nuxt.js',
      'express': 'Express',
      'fastify': 'Fastify',
      'nestjs': 'NestJS',
      'typescript': 'TypeScript',
      'tailwindcss': 'Tailwind CSS',
      'prisma': 'Prisma',
      'mongoose': 'MongoDB',
      'postgres': 'PostgreSQL',
      'redis': 'Redis',
      'graphql': 'GraphQL',
      'apollo': 'Apollo',
      'trpc': 'tRPC',
      'zod': 'Zod',
      'jest': 'Jest',
      'vitest': 'Vitest',
      'playwright': 'Playwright',
      'cypress': 'Cypress',
    };

    for (const [dep, tech] of Object.entries(techMap)) {
      if (Object.keys(allDeps).some(d => d.includes(dep))) {
        techStack.push(tech);
      }
    }

    return techStack;
  }
}
