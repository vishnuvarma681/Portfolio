
type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

export default async function handler(
  req: { method?: string },
  res: ApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader(
    'Cache-Control',
    's-maxage=1800, stale-while-revalidate=3600'
  );

  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'vishnu-varma-portfolio',
    };

    const [userResponse, reposResponse] = await Promise.all([
      fetch('https://api.github.com/users/vishnuvarma681', { headers }),
      fetch(
        'https://api.github.com/users/vishnuvarma681/repos?per_page=100&sort=updated',
        { headers }
      ),
    ]);

    if (!userResponse.ok || !reposResponse.ok) {
      throw new Error(
        `GitHub API error: ${userResponse.status}/${reposResponse.status}`
      );
    }

    const user = await userResponse.json();
    const repositories = await reposResponse.json();

    if (!Array.isArray(repositories)) {
      throw new Error('Invalid GitHub repository response');
    }

    const payload = {
      source: 'live',
      lastUpdated: new Date().toISOString(),
      profile: {
        login: user.login,
        name: user.name || 'Vishnu Varma',
        html_url: user.html_url,
        public_repos: user.public_repos,
        followers: user.followers,
        following: user.following,
      },
      repos: repositories.map((repo: any) => ({
        name: repo.name,
        description: repo.description,
        language: repo.language,
        stargazers_count: repo.stargazers_count,
        forks_count: repo.forks_count,
        updated_at: repo.updated_at,
        html_url: repo.html_url,
      })),
    };

    return res.status(200).json(payload);
  } catch (error) {
    console.error('GitHub API error:', error);

    return res.status(502).json({
      error: 'Unable to fetch GitHub repositories',
    });
  }
}
