import simpleGit, { SimpleGit, LogResult } from 'simple-git';
import { logger } from '../utils/logger.js';

export interface CommitInfo {
  hash: string;
  date: string;
  message: string;
  author: string;
  filesChanged: number;
}

export interface GitAnalysis {
  commits: CommitInfo[];
  totalCommits: number;
  contributors: string[];
  recentActivity: string;
}

export class GitAnalyzer {
  private git: SimpleGit;

  constructor(private projectPath: string) {
    this.git = simpleGit(projectPath);
  }

  /**
   * Check if directory is a git repository
   */
  async isGitRepo(): Promise<boolean> {
    try {
      await this.git.status();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get recent commits
   */
  async getRecentCommits(count: number = 5): Promise<CommitInfo[]> {
    try {
      const log: LogResult = await this.git.log({ maxCount: count });
      
      return log.all.map(commit => ({
        hash: commit.hash.substring(0, 7),
        date: commit.date,
        message: commit.message,
        author: commit.author_name,
        filesChanged: commit.diff?.files?.length || 0,
      }));
    } catch (error) {
      logger.warn('Failed to get git commits', { error: (error as Error).message });
      return [];
    }
  }

  /**
   * Get all contributors
   */
  async getContributors(): Promise<string[]> {
    try {
      const log = await this.git.log();
      const authors = new Set(log.all.map(c => c.author_name));
      return Array.from(authors);
    } catch (error) {
      logger.warn('Failed to get contributors', { error: (error as Error).message });
      return [];
    }
  }

  /**
   * Analyze git activity
   */
  async analyze(commitCount: number = 5): Promise<GitAnalysis | null> {
    const isRepo = await this.isGitRepo();
    
    if (!isRepo) {
      logger.debug('Not a git repository', { path: this.projectPath });
      return null;
    }

    const commits = await this.getRecentCommits(commitCount);
    const contributors = await this.getContributors();
    const totalCommits = (await this.git.log()).total;

    // Analyze recent activity
    let recentActivity = 'Active development';
    if (commits.length > 0) {
      const lastCommitDate = new Date(commits[0].date);
      const daysSinceLastCommit = Math.floor((Date.now() - lastCommitDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysSinceLastCommit === 0) {
        recentActivity = 'Very active (commits today)';
      } else if (daysSinceLastCommit < 7) {
        recentActivity = 'Active (commits this week)';
      } else if (daysSinceLastCommit < 30) {
        recentActivity = 'Regular updates (commits this month)';
      } else {
        recentActivity = `Last updated ${daysSinceLastCommit} days ago`;
      }
    }

    return {
      commits,
      totalCommits,
      contributors,
      recentActivity,
    };
  }

  /**
   * Summarize commits for content generation
   */
  summarizeCommits(commits: CommitInfo[]): string {
    if (commits.length === 0) return '';

    const summary: string[] = [];
    
    // Group commits by type
    const features: string[] = [];
    const fixes: string[] = [];
    const other: string[] = [];

    for (const commit of commits) {
      const msg = commit.message.toLowerCase();
      if (msg.includes('feat') || msg.includes('add') || msg.includes('implement')) {
        features.push(commit.message);
      } else if (msg.includes('fix') || msg.includes('bug')) {
        fixes.push(commit.message);
      } else {
        other.push(commit.message);
      }
    }

    if (features.length > 0) {
      summary.push(`New features: ${features.join(', ')}`);
    }
    if (fixes.length > 0) {
      summary.push(`Bug fixes: ${fixes.join(', ')}`);
    }
    if (other.length > 0 && summary.length < 2) {
      summary.push(`Updates: ${other.slice(0, 3).join(', ')}`);
    }

    return summary.join('\n');
  }
}
