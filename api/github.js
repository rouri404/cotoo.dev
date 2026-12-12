// Day of the latest GitHub activity. It comes from the contribution calendar, which also counts private repositories
// without exposing anything about them, and needs no more than the read:user scope
const QUERY = `query {
  user(login: "rouri404") {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

export default async function handler(req, res) {
  const { GITHUB_TOKEN } = process.env;

  if (!GITHUB_TOKEN) {
    return res.status(500).json({ error: "Missing GITHUB_TOKEN in environment variables" });
  }

  try {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: QUERY }),
    });

    // Cache Vercel response to prevent rate limits
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");

    if (!response.ok) {
      return res.status(response.status).json({ error: "GitHub API error" });
    }

    const data = await response.json();
    const weeks = data.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if (!weeks) {
      return res.status(502).json({ error: "GitHub API error" });
    }

    const last = weeks.flatMap((week) => week.contributionDays).filter((day) => day.contributionCount > 0).pop();
    return res.status(200).json(last ? { found: true, date: last.date } : { found: false });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
