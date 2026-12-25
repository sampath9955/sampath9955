import { mkdir, writeFile } from "node:fs/promises";

const username = "sampath9955";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required.");

const query = `query {
  user(login: "sampath9955") {
    login
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, first: 100) {
      totalCount
      nodes { stargazerCount primaryLanguage { name } }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "sampath9955-profile-dashboard" },
  body: JSON.stringify({ query })
});
if (!response.ok) throw new Error(`GitHub API request failed: ${response.status} ${await response.text()}`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(JSON.stringify(payload.errors));
const user = payload.data?.user;
if (!user) throw new Error("GitHub user was not returned.");
const repos = user.repositories.nodes;
const contributions = user.contributionsCollection;
const calendar = contributions.contributionCalendar;
const stats = {
  commits: contributions.totalCommitContributions,
  prs: contributions.totalPullRequestContributions,
  issues: contributions.totalIssueContributions,
  stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: user.repositories.totalCount,
  total: calendar.totalContributions
};
const langCounts = new Map();
for (const repo of repos) if (repo.primaryLanguage?.name) {
  const lang = repo.primaryLanguage.name;
  langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
}
const languages = [...langCounts.entries()].sort((a,b) => b[1]-a[1]).slice(0,8);
const days = calendar.weeks.flatMap(week => week.contributionDays);
const esc = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const avatarUrl = "https://avatars.githubusercontent.com/u/197084974?v=4";
const avatarResponse = await fetch(avatarUrl);
if (!avatarResponse.ok) throw new Error("Could not download GitHub avatar.");
const avatarType = avatarResponse.headers.get("content-type") || "image/png";
const avatar = Buffer.from(await avatarResponse.arrayBuffer()).toString("base64");
const projects = [
  ["CONNECTABLE AI","ACCESSIBILITY / ISL","Inclusive communication using sign-language and speech/text tools."],
  ["JEEVAN","AI / EMERGENCY RESPONSE","AI-assisted fire detection and emergency-response monitoring concept."],
  ["SENTINEL","AI / FIELD INSPECTION","Intelligent monitoring and inspection concept for field operations."],
  ["YOGSATHI","UI / UX DESIGN","Wellness-focused interface and user experience design."]
];
await mkdir("assets", { recursive: true });

for (const theme of ["dark","light"]) {
  const dark = theme === "dark";
  const c = dark
    ? { bg:"#0b0d12", panel:"#120b0d", tile:"#1d1115", line:"#43232b", ink:"#f7e9e9", muted:"#bd999e", red:"#ff3548", red2:"#bd1d36", zero:"#301a20" }
    : { bg:"#fff8f8", panel:"#ffffff", tile:"#fff0f2", line:"#efcbd1", ink:"#2a1115", muted:"#815c62", red:"#d91f38", red2:"#a9162b", zero:"#f4dce0" };
  const t = (x,y,s,size=14,fill=c.ink,weight=500,attrs="") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" ${attrs}>${esc(s)}</text>`;
  const panel = (y,h,body,delay) => `<g class="rise" style="animation-delay:${delay}s"><rect x="24" y="${y}" width="1072" height="${h}" rx="18" fill="${c.panel}" stroke="${c.line}"/>${body}</g>`;
  const tech = ["PYTHON","JAVA","C","TYPESCRIPT","JAVASCRIPT","REACT","NEXT.JS","FASTAPI","FIREBASE","GIT"];
  const techSvg = tech.map((name,i) => {
    const x=52+(i%5)*204, y=748+Math.floor(i/5)*94;
    return `<rect x="${x}" y="${y}" width="184" height="76" rx="11" fill="${c.tile}" stroke="${c.line}"/><rect x="${x+14}" y="${y+17}" width="38" height="38" rx="7" fill="${c.red2}"/>${t(x+33,y+42,name.slice(0,2),14,"#fff",800,'text-anchor="middle"')}${t(x+64,y+42,name,13,c.ink,700)}`;
  }).join("");
  const metricSvg = [["COMMITS",stats.commits],["PULL REQUESTS",stats.prs],["ISSUES",stats.issues],["STARS",stats.stars],["PUBLIC REPOS",stats.repos]].map(([label,value],i)=>{
    const x=52+(i%3)*350,y=1015+Math.floor(i/3)*108;
    return `<rect x="${x}" y="${y}" width="322" height="88" rx="12" fill="${c.tile}" stroke="${c.line}"/>${t(x+16,y+29,label,11,c.muted,700,'letter-spacing="1.2"')}${t(x+16,y+69,value,30,c.red,800)}`;
  }).join("");
  const langSvg=languages.map(([name,count],i)=>{
    const x=52+(i%4)*260,y=1285+Math.floor(i/4)*66;
    return `<rect x="${x}" y="${y}" width="238" height="52" rx="9" fill="${c.tile}" stroke="${c.line}"/>${t(x+13,y+22,name.toUpperCase(),11,c.ink,700)}${t(x+13,y+41,count+" public repos",10,c.muted,500)}`;
  }).join("");
  const heat=days.slice(-364).map((day,i)=>{
    const x=52+(i%52)*19.2,y=1530+Math.floor(i/52)*17.5,n=day.contributionCount;
    const fill=n===0?c.zero:n<3?"#f39aa4":n<6?"#ed5265":c.red2;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="13" height="12" rx="2" fill="${fill}"><title>${esc(day.date)}: ${n} contributions</title></rect>`;
  }).join("");
  const projectSvg=projects.map(([name,tag,desc],i)=>{
    const x=52+(i%2)*520,y=1790+Math.floor(i/2)*104;
    return `<rect x="${x}" y="${y}" width="492" height="88" rx="12" fill="${c.tile}" stroke="${c.line}"/>${t(x+16,y+25,name,14,c.red,800)}${t(x+16,y+45,tag,10,c.muted,700,'letter-spacing="1"')}${t(x+16,y+68,desc,11,c.ink,500)}`;
  }).join("");
  const timeline = [
    ["B.Tech CSE student building practical AI and software projects","NOW"],
    ["ConnectAble AI — inclusive communication and ISL technology","PROJECT"],
    ["Silver Medal — AP State Skills Competition 2026","SKILLS"],
    ["Selected for IndiaSkills 2026–27","NEXT"],
    ["8th Prize — MindSprint 2K26 National-Level Hackathon","2026"]
  ].map(([line,tag],i)=>`<rect x="52" y="${447+i*42}" width="10" height="10" rx="3" fill="${c.red}"/>${t(78,457+i*42,line,12,c.ink,600)}${t(1048,457+i*42,tag,10,c.muted,600,'text-anchor="end"')}`).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1120" height="2040" viewBox="0 0 1120 2040" role="img" aria-label="Sampath GitHub profile dashboard">
  <defs><style>text{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}.rise{opacity:0;transform:translateY(12px);animation:up .7s ease forwards}.cursor{animation:blink 1s steps(2,end) infinite}@keyframes up{to{opacity:1;transform:translateY(0)}}@keyframes blink{50%{opacity:.25}}@media(prefers-reduced-motion:reduce){.rise,.cursor{animation:none!important;opacity:1;transform:none}}</style></defs>
  <rect width="1120" height="2040" rx="22" fill="${c.bg}"/>
  ${panel(22,350,`<rect x="48" y="48" width="260" height="298" rx="12" fill="${c.tile}"/><image xlink:href="data:${avatarType};base64,${avatar}" x="48" y="48" width="260" height="298" preserveAspectRatio="xMidYMid slice"/><rect x="48" y="48" width="260" height="298" fill="none" stroke="${c.red}" stroke-width="2"/>${t(350,150,"S A M P A T H",54,c.red,900,'letter-spacing="2"')}${t(354,198,"B.Tech CSE  /  AI & ML ENTHUSIAST",16,c.ink,700)}${t(354,234,"Building useful software with AI, code and curiosity.",14,c.muted,500)}<circle cx="360" cy="278" r="5" fill="${c.red}" class="cursor"/>${t(376,283,"INDIA  ·  GITHUB / sampath9955",12,c.muted,600)}${t(354,320,"ACCESSIBILITY  •  COMPUTER VISION  •  FULL-STACK",11,c.red,700,'letter-spacing="1"')}`,0)}
  ${panel(390,320,`<rect x="52" y="416" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,426,"about",15,c.ink,800)}${t(137,426,"git log --graph",12,c.muted,500)}<path d="M57 450V650" stroke="${c.red}" stroke-width="2"/>${timeline}`,.1)}
  ${panel(730,260,`<rect x="52" y="756" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,766,"stack",15,c.ink,800)}${t(132,766,"ls ~/stack | wc -l",12,c.muted,500)}${techSvg}`,.2)}
  ${panel(1010,250,`<rect x="52" y="1036" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,1046,"stats",15,c.ink,800)}${t(132,1046,"github api // public profile data",12,c.muted,500)}${metricSvg}`,.3)}
  ${panel(1270,230,`<rect x="52" y="1296" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,1306,"languages",15,c.ink,800)}${t(174,1306,"primary language by public repository count",12,c.muted,500)}${langSvg}`,.4)}
  ${panel(1510,250,`<rect x="52" y="1536" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,1546,"contributions",15,c.ink,800)}${t(194,1546,"last 52 weeks · "+stats.total+" contributions",12,c.muted,500)}${heat}`,.5)}
  ${panel(1770,240,`<rect x="52" y="1796" width="9" height="9" rx="2" fill="${c.red}"/>${t(74,1806,"projects",15,c.ink,800)}${t(154,1806,"selected builds and concepts",12,c.muted,500)}${projectSvg}`,.6)}
  ${panel(2020,0,"",.7)}
  <text x="52" y="2025" font-size="12" fill="${c.muted}">SAMPATH  /  GITHUB.COM/SAMPATH9955  ·  REFRESHED AUTOMATICALLY</text>
  </svg>`;
  await writeFile(`assets/dashboard-${theme}.svg`,svg);
}
console.log("Dashboard generated", stats);
