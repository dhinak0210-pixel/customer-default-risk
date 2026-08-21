// Native global fetch used in Node 18+

export function parseGitHubUrl(url) {
  if (!url) return null;
  try {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    const match = cleanUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
    if (match && match[1] && match[2]) {
      return {
        owner: match[1],
        name: match[2].replace(/\.git$/i, '')
      };
    }
  } catch (e) {}
  return null;
}

export async function fetchRepo(repoUrl, maxRetries = 3) {
  console.log(`[GitHub Agent] Inspecting repository URL: ${repoUrl}`);
  const parsed = parseGitHubUrl(repoUrl);

  if (!parsed) {
    console.warn('[GitHub Agent] Invalid GitHub URL format provided.');
    return {
      exists: false,
      error: 'Invalid GitHub URL format. URL must be like https://github.com/owner/repository'
    };
  }

  const { owner, name } = parsed;
  const token = process.env.GITHUB_PAT || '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';
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'Data-Analytics-Hackathon-Evaluator'
  };

  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // 1. Repository main endpoint
      const repoRes = await fetch(`https://api.github.com/repos/${owner}/${name}`, { headers });
      
      const rateLimitRemaining = repoRes.headers.get('x-ratelimit-remaining');
      if (rateLimitRemaining !== null) {
        console.log(`[GitHub API RateLimit] Remaining requests: ${rateLimitRemaining}`);
        if (parseInt(rateLimitRemaining, 10) === 0) {
          console.warn('[GitHub API RateLimit Exceeded] Backing off...');
          await new Promise(r => setTimeout(r, 3000));
        }
      }

      if (!repoRes.ok) {
        if (repoRes.status === 404) {
          console.warn(`[GitHub Agent] Repository ${owner}/${name} not found or is private.`);
          return {
            exists: false,
            owner,
            name,
            error: 'Repository not found or is private.'
          };
        }
        throw new Error(`GitHub API returned HTTP ${repoRes.status}`);
      }

      const repoData = await repoRes.json();

      // 2. Languages breakdown
      let languages = {};
      try {
        const langRes = await fetch(`https://api.github.com/repos/${owner}/${name}/languages`, { headers });
        if (langRes.ok) {
          languages = await langRes.json();
        }
      } catch (e) {}

      // 3. Commit count calculation
      let commit_count = 0;
      try {
        const commitsRes = await fetch(`https://api.github.com/repos/${owner}/${name}/commits?per_page=1`, { headers });
        if (commitsRes.ok) {
          const linkHeader = commitsRes.headers.get('link');
          if (linkHeader) {
            const match = linkHeader.match(/page=(\d+)>; rel="last"/);
            if (match && match[1]) {
              commit_count = parseInt(match[1], 10);
            }
          }
          if (!commit_count) {
            const commitList = await commitsRes.json();
            if (Array.isArray(commitList)) commit_count = commitList.length;
          }
        }
      } catch (e) {}

      // 4. README content
      let readme_content = '';
      try {
        const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${name}/readme`, { headers });
        if (readmeRes.ok) {
          const readmeData = await readmeRes.json();
          if (readmeData.content) {
            readme_content = Buffer.from(readmeData.content, 'base64').toString('utf-8');
          }
        }
      } catch (e) {}

      console.log(`[GitHub Agent] Successfully inspected ${owner}/${name}: ${commit_count} commits found.`);

      return {
        exists: true,
        owner,
        name,
        description: repoData.description || 'No description provided.',
        default_branch: repoData.default_branch || 'main',
        languages,
        commit_count: commit_count || 1,
        readme_content: readme_content || 'No README file found.',
        created_at: repoData.created_at,
        pushed_at: repoData.pushed_at,
        stars: repoData.stargazers_count || 0,
        forks: repoData.forks_count || 0
      };

    } catch (err) {
      console.error(`[GitHub Agent Error] Attempt ${attempt}/${maxRetries} failed: ${err.message}`);
      if (attempt < maxRetries) {
        const backoffMs = Math.pow(2, attempt) * 1000;
        await new Promise(r => setTimeout(r, backoffMs));
      }
    }
  }

  return {
    exists: false,
    owner,
    name,
    error: 'Failed to fetch repository details after 3 attempts.'
  };
}
