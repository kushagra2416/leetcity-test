// ─── LeetCode API Layer ──────────────────────────────────────
// Fetches user data from LeetCode's GraphQL endpoint.
// Falls back to the community alfa-leetcode-api if direct calls fail.

export const FETCH_TIMEOUT_MS = 15_000;

// ─── Types ───────────────────────────────────────────────────

export interface LeetCodeUserData {
  username: string;
  avatar_url: string | null;
  real_name: string | null;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  total_solved: number;
  easy_total: number;
  medium_total: number;
  hard_total: number;
  acceptance_rate: number;
  ranking: number;
  contest_rating: number;
  contests_attended: number;
  contribution_points: number;
  reputation: number;
}

export class LeetCodeFetchError extends Error {
  code: "not_found" | "rate_limit" | "api_error";
  status: number;
  constructor(code: LeetCodeFetchError["code"], message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// ─── GraphQL Queries ─────────────────────────────────────────

const USER_PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
        reputation
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      contributions {
        points
      }
    }
    allQuestionsCount {
      difficulty
      count
    }
  }
`;

const CONTEST_QUERY = `
  query getUserContestInfo($username: String!) {
    userContestRanking(username: $username) {
      rating
      attendedContestsCount
    }
  }
`;

// ─── Direct LeetCode GraphQL Fetch ───────────────────────────

async function fetchFromLeetCodeGraphQL(username: string): Promise<LeetCodeUserData | null> {
  try {
    const [profileRes, contestRes] = await Promise.all([
      fetch("https://leetcode.com/graphql/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Referer": "https://leetcode.com",
          "User-Agent": "LeetCity/1.0",
        },
        body: JSON.stringify({
          query: USER_PROFILE_QUERY,
          variables: { username },
        }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }),
      fetch("https://leetcode.com/graphql/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Referer": "https://leetcode.com",
          "User-Agent": "LeetCity/1.0",
        },
        body: JSON.stringify({
          query: CONTEST_QUERY,
          variables: { username },
        }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }),
    ]);

    if (!profileRes.ok) return null;

    const profileJson = await profileRes.json();
    const contestJson = contestRes.ok ? await contestRes.json() : null;

    const user = profileJson?.data?.matchedUser;
    if (!user) return null;

    // Parse submission stats by difficulty
    const acStats = user.submitStatsGlobal?.acSubmissionNum ?? [];
    const getCount = (diff: string) =>
      acStats.find((s: { difficulty: string; count: number }) => s.difficulty === diff)?.count ?? 0;

    // Parse total questions by difficulty
    const allQuestions = profileJson?.data?.allQuestionsCount ?? [];
    const getTotal = (diff: string) =>
      allQuestions.find((q: { difficulty: string; count: number }) => q.difficulty === diff)?.count ?? 0;

    // Calculate acceptance rate from total submissions
    const totalSolved = getCount("All");

    const contestData = contestJson?.data?.userContestRanking;

    return {
      username: user.username,
      avatar_url: user.profile?.userAvatar ?? null,
      real_name: user.profile?.realName ?? null,
      easy_solved: getCount("Easy"),
      medium_solved: getCount("Medium"),
      hard_solved: getCount("Hard"),
      total_solved: totalSolved,
      easy_total: getTotal("Easy"),
      medium_total: getTotal("Medium"),
      hard_total: getTotal("Hard"),
      acceptance_rate: totalSolved > 0 ? Math.round((totalSolved / (getTotal("Easy") + getTotal("Medium") + getTotal("Hard"))) * 10000) / 100 : 0,
      ranking: user.profile?.ranking ?? 0,
      contest_rating: Math.round(contestData?.rating ?? 0),
      contests_attended: contestData?.attendedContestsCount ?? 0,
      contribution_points: user.contributions?.points ?? 0,
      reputation: user.profile?.reputation ?? 0,
    };
  } catch {
    return null;
  }
}

// ─── Fallback: Community API ─────────────────────────────────

async function fetchFromCommunityAPI(username: string): Promise<LeetCodeUserData | null> {
  try {
    const [profileRes, solvedRes] = await Promise.all([
      fetch(`https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }),
      fetch(`https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}/solved`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }),
    ]);

    if (!profileRes.ok || !solvedRes.ok) return null;

    const profile = await profileRes.json();
    const solved = await solvedRes.json();

    if (!profile || profile.errors) return null;

    return {
      username: profile.username ?? username,
      avatar_url: profile.avatar ?? null,
      real_name: profile.name ?? null,
      easy_solved: solved.easySolved ?? 0,
      medium_solved: solved.mediumSolved ?? 0,
      hard_solved: solved.hardSolved ?? 0,
      total_solved: solved.solvedProblem ?? 0,
      easy_total: solved.totalEasy ?? 0,
      medium_total: solved.totalMedium ?? 0,
      hard_total: solved.totalHard ?? 0,
      acceptance_rate: typeof profile.acceptanceRate === "number"
        ? profile.acceptanceRate
        : parseFloat(profile.acceptanceRate) || 0,
      ranking: profile.ranking ?? 0,
      contest_rating: 0,
      contests_attended: 0,
      contribution_points: profile.contributionPoint ?? 0,
      reputation: profile.reputation ?? 0,
    };
  } catch {
    return null;
  }
}

// ─── Main Fetch Function ─────────────────────────────────────

/**
 * Fetch LeetCode user data. Tries the direct GraphQL API first,
 * falls back to the community API if that fails.
 * Throws LeetCodeFetchError for known error cases.
 */
export async function fetchLeetCodeUserData(username: string): Promise<LeetCodeUserData> {
  // Try direct GraphQL first
  let data = await fetchFromLeetCodeGraphQL(username);

  // Fallback to community API
  if (!data) {
    data = await fetchFromCommunityAPI(username);
  }

  if (!data) {
    throw new LeetCodeFetchError(
      "not_found",
      `LeetCode user "${username}" not found or API unavailable.`,
      404,
    );
  }

  // Validate: user exists but has no data
  if (data.total_solved === 0 && data.ranking === 0) {
    // Check if user actually exists by verifying we got a real username back
    if (!data.username) {
      throw new LeetCodeFetchError(
        "not_found",
        `LeetCode user "${username}" not found.`,
        404,
      );
    }
  }

  return data;
}
