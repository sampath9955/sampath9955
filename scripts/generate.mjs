import { mkdir, writeFile } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN;
const username = "sampath9955";
const avatarUrl = "https://avatars.githubusercontent.com/u/197084974?v=4";

async function github(query) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "sampath9955-profile-cards"
    },
    body: JSON.stringify({ query })
  });
  if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
  const json = await response.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data.user;
}

const query = `query {
  user(login: "sampath9955") {
    name login avatarUrl
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, first: 100) {
      totalCount
      nodes {
        stargazerCount
        forkCount
        primaryLanguage { name }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount color }
        }
      }
    }
  }
}`;

const data = await github(query);
const repos = data.repositories.nodes;
const stats = {
  commits: data.contributionsCollection.totalCommitContributions,
  prs: data.contributionsCollection.totalPullRequestContributions,
  issues: data.contributionsCollection.totalIssueContributions,
  stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: data.repositories.totalCount,
  contributions: data.contributionsCollection.contributionCalendar.totalContributions
};
const languageCounts = new Map();
for (const repo of repos) {
  if (repo.primaryLanguage?.name) {
    languageCounts.set(repo.primaryLanguage.name, (languageCounts.get(repo.primaryLanguage.name) || 0) + 1);
  }
}
const languages = [...languageCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
const days = data.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays).slice(-182);
const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const avatarResponse = await fetch(avatarUrl);
const avatarBase64 = Buffer.from(await avatarResponse.arrayBuffer()).toString("base64");
const avatarType = avatarResponse.headers.get("content-type") || "image/png";

await mkdir("assets", { recursive: true });
for (const theme of ["light", "dark"]) {
  const dark = theme === "dark";
  const bg = dark ? "#160b12" : "#fff8fa";
  const panel = dark ? "#24121c" : "#ffffff";
  const ink = dark ? "#ffeaf0" : "#35101f";
  const muted = dark ? "#c99eae" : "#805b68";
  const accent = "#b51f4b";
  const grid = days.map((day, i) => {
    const x = 56 + (i % 26) * 16;
    const y = 690 + Math.floor(i / 26) * 16;
    const fill = day.contributionCount === 0 ? (dark ? "#492638" : "#f4dce4") : day.contributionCount < 3 ? "#e9a0b5" : day.contributionCount < 6 ? "#d95b7c" : "#a5103d";
    return `<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${fill}"><title>${esc(day.date)}: ${day.contributionCount} contributions</title></rect>`;
  }).join("");
  const statItems = [
    ["COMMITS", stats.commits], ["PULL REQUESTS", stats.prs],
    ["ISSUES", stats.issues], ["STARS", stats.stars], ["REPOSITORIES", stats.repos]
  ];
  const statSvg = statItems.map((item, i) => {
    const x = 56 + (i % 3) * 360;
    const y = 260 + Math.floor(i / 3) * 118;
    return `<g><rect x="${x}" y="${y}" width="330" height="94" rx="14" fill="${dark ? "#321827" : "#fff0f4"}" stroke="${dark ? "#633047" : "#f0c6d3"}"/><text x="${x + 20}" y="${y + 34}" class="small">${item[0]}</text><text x="${x + 20}" y="${y + 73}" class="number">${item[1]}</text></g>`;
  }).join("");
  const languageSvg = languages.map(([name, count], i) => {
    const x = 56 + i * 180;
    return `<g><rect x="${x}" y="530" width="150" height="60" rx="12" fill="${dark ? "#321827" : "#fff0f4"}"/><text x="${x + 14}" y="554" class="small">${esc(name.toUpperCase())}</text><text x="${x + 14}" y="578" class="label">${count} repos</text></g>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="840" viewBox="0 0 1120 840" role="img" aria-label="Animated GitHub profile dashboard for SAMPATH">
  <defs><style>
    text{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;fill:${ink}}
    .small{font-size:12px;letter-spacing:1.6px;fill:${muted}}
    .number{font-size:30px;font-weight:800;fill:${accent}}
    .label{font-size:13px;fill:${muted}}
    .heading{font-size:19px;font-weight:800;letter-spacing:2px}
    .fade{animation:fade 1.2s ease both}
    .rise{animation:rise .8s ease both}
    @keyframes fade{from{opacity:0}to{opacity:1}}
    @keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important}}
  </style></defs>
  <rect width="1120" height="840" rx="24" fill="${bg}"/>
  <rect x="24" y="24" width="1072" height="190" rx="20" fill="${panel}" stroke="${dark ? "#633047" : "#f0c6d3"}"/>
  <image href="data:${avatarType};base64,${avatarBase64}" x="56" y="54" width="112" height="112" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated"/>
  <text x="196" y="92" font-size="40" font-weight="900" letter-spacing="4" fill="${accent}" class="rise">SAMPATH</text>
  <text x="198" y="125" class="label">AI / ML • FULL-STACK DEVELOPMENT • ACCESSIBILITY</text>
  <text x="198" y="157" class="small">GITHUB PROFILE // ${username.toUpperCase()} // LIVE DATA</text>
  <text x="56" y="245" class="heading">01 / ACTIVITY METRICS</text>
  ${statSvg}
  <text x="56" y="505" class="heading">02 / TOP LANGUAGES BY REPOSITORY COUNT</text>
  ${languageSvg || '<text x="56" y="560" class="label">Language data will appear after the first successful API run.</text>'}
  <text x="56" y="655" class="heading">03 / CONTRIBUTION GRID</text>
  <text x="56" y="675" class="small">LAST 26 WEEKS • ${stats.contributions} CONTRIBUTIONS IN CURRENT YEAR WINDOW</text>
  ${grid}
  <text x="56" y="820" class="small">GENERATED AUTOMATICALLY • ${new Date().toISOString().slice(0,10)}</text>
  <animate attributeName="opacity" values="0.94;1;0.94" dur="7s" repeatCount="indefinite"/>
</svg>`;
  await writeFile(`assets/profile-${theme}.svg`, svg);
}
console.log("Generated light and dark profile cards.", stats);
