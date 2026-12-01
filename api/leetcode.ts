
type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const FALLBACK = {
  source: 'snapshot',
  lastUpdated: '2026-11-21T00:14:00Z',
  username: 'VishnuNVarma',
  ranking: 164705,
  totalSolved: 573,
  totalSubmissions: 694,
  easySolved: 337,
  mediumSolved: 229,
  hardSolved: 7,
  streak: 260,
  totalActiveDays: 262,
  contestRating: 1621,
  attendedContests: 8,
  topPercentage: 21.87,
  badges: [
    '200 Days Badge 2026',
    '100 Days Badge 2026',
    '50 Days Badge 2026',
  ],
  languages: [
    { languageName: 'Java', problemsSolved: 550 },
    { languageName: 'MySQL', problemsSolved: 22 },
    { languageName: 'Python', problemsSolved: 1 },
    { languageName: 'Bash', problemsSolved: 1 },
  ],
};

export default async function handler(
  req: { method?: string },
  res: ApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

  const query = `
    query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          ranking
        }
        submitStats {
          acSubmissionNum {
            difficulty
            count
            submissions
          }
        }
        badges {
          displayName
        }
        userCalendar {
          streak
          totalActiveDays
        }
        languageProblemCount {
          languageName
          problemsSolved
        }
      }
      userContestRanking(username: $username) {
        attendedContestsCount
        rating
        topPercentage
      }
    }
  `;

  try {
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        'User-Agent': 'Mozilla/5.0',
      },
      body: JSON.stringify({
        query,
        variables: { username: 'VishnuNVarma' },
      }),
    });

    if (!response.ok) {
      throw new Error(`LeetCode returned ${response.status}`);
    }

    const json = await response.json();
    const user = json?.data?.matchedUser;
    const contest = json?.data?.userContestRanking;

    if (!user) {
      throw new Error('LeetCode profile not found');
    }

    const submissions = user.submitStats?.acSubmissionNum || [];

    const getCount = (difficulty: string) =>
      submissions.find((item: any) => item.difficulty === difficulty)?.count ?? 0;

    const allSubmissions =
      submissions.find((item: any) => item.difficulty === 'All')?.submissions ?? 0;

    return res.status(200).json({
      source: 'live',
      lastUpdated: new Date().toISOString(),
      username: user.username,
      ranking: user.profile?.ranking ?? FALLBACK.ranking,
      totalSolved: getCount('All'),
      totalSubmissions: allSubmissions,
      easySolved: getCount('Easy'),
      mediumSolved: getCount('Medium'),
      hardSolved: getCount('Hard'),
      streak: user.userCalendar?.streak ?? FALLBACK.streak,
      totalActiveDays:
        user.userCalendar?.totalActiveDays ?? FALLBACK.totalActiveDays,
      contestRating: Math.round(contest?.rating ?? FALLBACK.contestRating),
      attendedContests:
        contest?.attendedContestsCount ?? FALLBACK.attendedContests,
      topPercentage: Number(
        (contest?.topPercentage ?? FALLBACK.topPercentage).toFixed(2)
      ),
      badges: (user.badges || []).map((badge: any) => badge.displayName),
      languages: user.languageProblemCount || FALLBACK.languages,
    });
  } catch (error) {
    console.error('LeetCode API error:', error);
    return res.status(200).json(FALLBACK);
  }
}
