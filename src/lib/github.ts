export interface GitHubRepoStats {
  exists: boolean;
  error?: string;
  owner?: string;
  repo?: string;
  description?: string;
  default_branch?: string;
  languages?: Record<string, number>;
  commit_count?: number;
  readme_content?: string;
  stars?: number;
  forks?: number;
}

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  if (!url) return null;
  try {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    const match = cleanUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
    if (match && match[1] && match[2]) {
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/i, '')
      };
    }
  } catch (e) {}
  return null;
}

export async function fetchGitHubRepoStats(url: string): Promise<GitHubRepoStats> {
  const parsed = parseGitHubUrl(url);
  if (!parsed) {
    return {
      exists: false,
      error: 'Invalid GitHub URL format. URL must be like https://github.com/owner/repository'
    };
  }

  const { owner, repo } = parsed;
  const token = process.env.GITHUB_PAT;
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'Data-Analytics-Hackathon-Evaluator'
  };

  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  try {
    // 1. Fetch main repo details
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    if (!repoRes.ok) {
      if (repoRes.status === 404) {
        return {
          exists: false,
          owner,
          repo,
          error: 'GitHub repository not found or is private. Repositories must be public for evaluation.'
        };
      }
      return {
        exists: false,
        owner,
        repo,
        error: `GitHub API returned HTTP status ${repoRes.status}`
      };
    }

    const repoData = await repoRes.json();

    // 2. Fetch languages breakdown
    let languages: Record<string, number> = {};
    try {
      const langRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers });
      if (langRes.ok) {
        languages = await langRes.json();
      }
    } catch (e) {}

    // 3. Fetch commit count (via commits endpoint, per_page=1 to get last page link header or array length)
    let commitCount = 0;
    try {
      const commitsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`, { headers });
      if (commitsRes.ok) {
        const linkHeader = commitsRes.headers.get('link');
        if (linkHeader) {
          const match = linkHeader.match(/page=(\d+)>; rel="last"/);
          if (match && match[1]) {
            commitCount = parseInt(match[1], 10);
          }
        }
        if (!commitCount) {
          const commitList = await commitsRes.json();
          if (Array.isArray(commitList)) commitCount = commitList.length;
        }
      }
    } catch (e) {}

    // 4. Fetch README content
    let readmeContent = '';
    try {
      const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers });
      if (readmeRes.ok) {
        const readmeData = await readmeRes.json();
        if (readmeData.content) {
          readmeContent = Buffer.from(readmeData.content, 'base64').toString('utf-8');
        }
      }
    } catch (e) {}

    return {
      exists: true,
      owner,
      repo,
      description: repoData.description || 'No description provided.',
      default_branch: repoData.default_branch || 'main',
      languages,
      commit_count: commitCount || 1,
      readme_content: readmeContent || 'No README.md file found.',
      stars: repoData.stargazers_count || 0,
      forks: repoData.forks_count || 0
    };
  } catch (err: any) {
    return {
      exists: false,
      owner,
      repo,
      error: err.message || 'Network error fetching GitHub repository stats.'
    };
  }
}
