import { connection, NextResponse } from "next/server";

const GITHUB_USERNAME = "tanwar21-code";

export type ContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

export type LanguageStat = {
  name: string;
  color: string;
  percent: number;
  bytes: number;
};

export type RepoSummary = {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
  languageColor: string;
  updatedAt: string;
};

export type GitHubStatsPayload = {
  username: string;
  name: string;
  bio: string | null;
  location: string | null;
  profileUrl: string;
  source: "graphql" | "rest" | "fallback";
  kpis: {
    totalContributions: number;
    totalStars: number;
    publicRepos: number;
    followers: number;
  };
  weeks: ContributionDay[][];
  languages: LanguageStat[];
  recentRepos: RepoSummary[];
};

const LANGUAGE_COLORS: Record<string, string> = {
  Python: "#38BDF8",
  TypeScript: "#3178C6",
  JavaScript: "#F7DF1E",
  "C++": "#F34B7D",
  CUDA: "#76B900",
  CSS: "#A78BFA",
  HTML: "#E34C26",
  Jupyter: "#DA5B0B",
  "Jupyter Notebook": "#DA5B0B",
  Shell: "#89E051",
};

function getLanguageColor(name: string | null, fallback?: string | null): string {
  if (fallback) return fallback;
  if (!name) return "#8E95A5";
  return LANGUAGE_COLORS[name] ?? "#38BDF8";
}

function mapContributionLevel(level: string): 0 | 1 | 2 | 3 | 4 {
  switch (level) {
    case "FIRST_QUARTILE":
      return 1;
    case "SECOND_QUARTILE":
      return 2;
    case "THIRD_QUARTILE":
      return 3;
    case "FOURTH_QUARTILE":
      return 4;
    default:
      return 0;
  }
}

function buildEmptyCalendarWeeks(totalWeeks = 52): ContributionDay[][] {
  const weeks: ContributionDay[][] = [];
  const today = new Date();
  const dayOfWeek = today.getUTCDay();
  const start = new Date(today);
  start.setUTCDate(today.getUTCDate() - (totalWeeks * 7 - 1 + dayOfWeek));

  for (let w = 0; w < totalWeeks; w++) {
    const week: ContributionDay[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(start);
      cellDate.setUTCDate(start.getUTCDate() + w * 7 + d);
      week.push({
        date: cellDate.toISOString().slice(0, 10),
        count: 0,
        level: 0,
      });
    }
    weeks.push(week);
  }
  return weeks;
}

const GITHUB_GRAPHQL_QUERY = `
  query($login: String!) {
    user(login: $login) {
      name
      bio
      location
      followers {
        totalCount
      }
      repositories(
        first: 60
        isFork: false
        privacy: PUBLIC
        ownerAffiliations: OWNER
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          pushedAt
          updatedAt
          primaryLanguage {
            name
            color
          }
          languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

export async function GET() {
  await connection();

  const token = process.env.GITHUB_TOKEN?.trim();

  // 1. Primary path: GitHub GraphQL API when server-side token is configured
  if (token) {
    try {
      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "Himanshu-Tanwar-Portfolio",
        },
        body: JSON.stringify({
          query: GITHUB_GRAPHQL_QUERY,
          variables: { login: GITHUB_USERNAME },
        }),
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6500),
      });

      if (gqlRes.ok) {
        const json = await gqlRes.json();
        const user = json?.data?.user;

        if (user) {
          const repos = (user.repositories?.nodes ?? []) as Array<{
            name: string;
            description: string | null;
            url: string;
            stargazerCount: number;
            forkCount: number;
            pushedAt: string;
            updatedAt: string;
            primaryLanguage: { name: string; color: string | null } | null;
            languages: {
              edges: Array<{
                size: number;
                node: { name: string; color: string | null };
              }>;
            };
          }>;

          const totalStars = repos.reduce(
            (acc, r) => acc + (r.stargazerCount ?? 0),
            0
          );

          const langTotals = new Map<string, { bytes: number; color: string }>();
          for (const repo of repos) {
            for (const edge of repo.languages?.edges ?? []) {
              const langName = edge.node.name;
              const prev = langTotals.get(langName);
              langTotals.set(langName, {
                bytes: (prev?.bytes ?? 0) + edge.size,
                color: getLanguageColor(langName, edge.node.color),
              });
            }
          }

          const totalBytes = Array.from(langTotals.values()).reduce(
            (sum, v) => sum + v.bytes,
            0
          );

          const languages: LanguageStat[] = Array.from(langTotals.entries())
            .sort((a, b) => b[1].bytes - a[1].bytes)
            .slice(0, 6)
            .map(([name, info]) => ({
              name,
              color: info.color,
              bytes: info.bytes,
              percent:
                totalBytes > 0
                  ? Math.round((info.bytes / totalBytes) * 1000) / 10
                  : 0,
            }));

          const rawWeeks = (user.contributionsCollection?.contributionCalendar
            ?.weeks ?? []) as Array<{
            contributionDays: Array<{
              date: string;
              contributionCount: number;
              contributionLevel: string;
            }>;
          }>;

          const weeks: ContributionDay[][] = rawWeeks.map((w) =>
            w.contributionDays.map((d) => ({
              date: d.date,
              count: d.contributionCount,
              level: mapContributionLevel(d.contributionLevel),
            }))
          );

          const payload: GitHubStatsPayload = {
            username: GITHUB_USERNAME,
            name: user.name || "Himanshu Tanwar",
            bio: user.bio ?? null,
            location: user.location ?? null,
            profileUrl: `https://github.com/${GITHUB_USERNAME}`,
            source: "graphql",
            kpis: {
              totalContributions:
                user.contributionsCollection?.contributionCalendar
                  ?.totalContributions ?? 0,
              totalStars,
              publicRepos: user.repositories?.totalCount ?? repos.length,
              followers: user.followers?.totalCount ?? 0,
            },
            weeks: weeks.length > 0 ? weeks : buildEmptyCalendarWeeks(52),
            languages,
            recentRepos: repos.slice(0, 5).map((r) => ({
              name: r.name,
              description: r.description,
              url: r.url,
              stars: r.stargazerCount,
              forks: r.forkCount,
              language: r.primaryLanguage?.name ?? null,
              languageColor: getLanguageColor(
                r.primaryLanguage?.name ?? null,
                r.primaryLanguage?.color
              ),
              updatedAt: r.pushedAt || r.updatedAt,
            })),
          };

          return NextResponse.json(payload);
        }
      }
    } catch {
      // Fall through cleanly to unauthenticated REST fallback
    }
  }

  // 2. Unauthenticated REST fallback
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "Himanshu-Tanwar-Portfolio",
    };

    const [profileRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, {
        headers,
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(
        `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=pushed`,
        {
          headers,
          next: { revalidate: 3600 },
          signal: AbortSignal.timeout(6000),
        }
      ),
      fetch(
        `https://api.github.com/users/${GITHUB_USERNAME}/events/public?per_page=100`,
        {
          headers,
          next: { revalidate: 3600 },
          signal: AbortSignal.timeout(6000),
        }
      ),
    ]);

    if (profileRes.ok && reposRes.ok) {
      const profile = (await profileRes.json()) as {
        name?: string;
        bio?: string | null;
        location?: string | null;
        public_repos?: number;
        followers?: number;
      };
      const allRepos = (await reposRes.json()) as Array<{
        name: string;
        description: string | null;
        html_url: string;
        fork: boolean;
        stargazers_count: number;
        forks_count: number;
        language: string | null;
        size: number;
        pushed_at: string;
        updated_at: string;
      }>;

      const ownRepos = allRepos.filter((r) => !r.fork);
      const totalStars = ownRepos.reduce(
        (sum, r) => sum + (r.stargazers_count ?? 0),
        0
      );

      const langMap = new Map<string, number>();
      for (const r of ownRepos) {
        if (!r.language) continue;
        langMap.set(
          r.language,
          (langMap.get(r.language) ?? 0) + Math.max(1, r.size)
        );
      }

      const totalWeight = Array.from(langMap.values()).reduce(
        (a, b) => a + b,
        0
      );
      const languages: LanguageStat[] = Array.from(langMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, weight]) => ({
          name,
          color: getLanguageColor(name),
          bytes: weight * 1024,
          percent:
            totalWeight > 0
              ? Math.round((weight / totalWeight) * 1000) / 10
              : 0,
        }));

      const weeks = buildEmptyCalendarWeeks(52);
      const dateCount = new Map<string, number>();

      if (eventsRes.ok) {
        const events = (await eventsRes.json()) as Array<{
          type: string;
          created_at: string;
          payload?: { size?: number };
        }>;
        for (const ev of events) {
          const day = ev.created_at?.slice(0, 10);
          if (!day) continue;
          const inc =
            ev.type === "PushEvent" ? Math.max(1, ev.payload?.size ?? 1) : 1;
          dateCount.set(day, (dateCount.get(day) ?? 0) + inc);
        }
      }

      for (const r of ownRepos) {
        const day = r.pushed_at?.slice(0, 10);
        if (day && !dateCount.has(day)) {
          dateCount.set(day, 1);
        }
      }

      let inferredContributions = 0;
      for (const week of weeks) {
        for (const cell of week) {
          const cnt = dateCount.get(cell.date) ?? 0;
          cell.count = cnt;
          cell.level =
            cnt === 0 ? 0 : cnt >= 6 ? 4 : cnt >= 4 ? 3 : cnt >= 2 ? 2 : 1;
          inferredContributions += cnt;
        }
      }

      const payload: GitHubStatsPayload = {
        username: GITHUB_USERNAME,
        name: profile.name || "Himanshu Tanwar",
        bio: profile.bio ?? null,
        location: profile.location ?? null,
        profileUrl: `https://github.com/${GITHUB_USERNAME}`,
        source: "rest",
        kpis: {
          totalContributions: inferredContributions,
          totalStars,
          publicRepos: profile.public_repos ?? ownRepos.length,
          followers: profile.followers ?? 0,
        },
        weeks,
        languages,
        recentRepos: ownRepos.slice(0, 5).map((r) => ({
          name: r.name,
          description: r.description,
          url: r.html_url,
          stars: r.stargazers_count,
          forks: r.forks_count,
          language: r.language,
          languageColor: getLanguageColor(r.language),
          updatedAt: r.pushed_at || r.updated_at,
        })),
      };

      return NextResponse.json(payload);
    }
  } catch {
    // Fall through cleanly to offline fallback
  }

  // 3. Offline / rate-limit resilient fallback
  const fallbackPayload: GitHubStatsPayload = {
    username: GITHUB_USERNAME,
    name: "Himanshu Tanwar",
    bio: "AI Engineer — Computer Vision, Agentic Systems & Edge Inference",
    location: "India",
    profileUrl: `https://github.com/${GITHUB_USERNAME}`,
    source: "fallback",
    kpis: {
      totalContributions: 0,
      totalStars: 0,
      publicRepos: 0,
      followers: 0,
    },
    weeks: buildEmptyCalendarWeeks(52),
    languages: [],
    recentRepos: [],
  };

  return NextResponse.json(fallbackPayload);
}
