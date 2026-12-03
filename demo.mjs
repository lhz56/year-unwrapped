// Writes demo/data.json: a made-up developer's year, so you can see the story without a GitHub login.
// Usage: node demo.mjs && node build.mjs --data demo/data.json --out demo/wrapped.html --open
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rand() * a.length)];

const YEAR = 2026, today = '2026-12-03';
const repos = [
  ['ada-demo/lighthouse', 'TypeScript', 412, true], ['ada-demo/tidepool', 'Rust', 236, false], ['ada-demo/notebook-api', 'Python', 188, true],
  ['ada-demo/fieldkit', 'Swift', 141, false], ['harbor-labs/harbor-web', 'TypeScript', 97, true], ['ada-demo/dotfiles', 'Shell', 40, false],
];
const words = ['sync', 'offline', 'cache', 'search', 'onboarding', 'streaming', 'retry', 'export', 'keyboard', 'sync', 'cache', 'offline'];
const verbs = ['Make', 'Keep', 'Let', 'Show', 'Speed up', 'Teach', 'Fix'];

const days = [];
const start = new Date(Date.UTC(YEAR, 0, 1));
for (let t = start; t.toISOString().slice(0, 10) <= `${YEAR}-12-31`; t = new Date(t.getTime() + 864e5)) {
  const date = t.toISOString().slice(0, 10), m = t.getUTCMonth(), wd = t.getUTCDay();
  const season = 0.5 + 0.5 * Math.sin((m - 2) / 12 * Math.PI * 2) + (m === 9 ? 0.9 : 0);
  const busy = rand() < 0.68 + 0.2 * season - (wd === 0 ? 0.25 : 0);
  const streak = date >= '2026-06-02' && date <= '2026-08-29';
  let n = busy || streak ? Math.max(1, Math.round(rand() * 14 * season + rand() * 4)) : 0;
  if (date === '2026-10-17') n = 61;
  days.push({ date, weekday: wd, contributionCount: date <= today ? n : 0 });
}

const commits = [];
for (const [name, , count] of repos) {
  for (let i = 0; i < count; i++) {
    const d = pick(days.filter((x) => x.contributionCount > 0));
    const hour = rand() < 0.55 ? pick([21, 22, 23, 0, 1]) : pick([10, 11, 13, 14, 15, 16, 17]);
    const date = new Date(`${d.date}T00:00:00-05:00`);
    date.setHours(date.getHours() + hour, Math.floor(rand() * 60));
    commits.push({ repo: name, date: date.toISOString(), msg: `${pick(verbs)} ${pick(words)} ${pick(['work on slow networks', 'survive a restart', 'feel instant', 'in the settings page', 'for large files'])}` });
  }
}
for (let i = 0; i < 6; i++) commits.push({ repo: 'ada-demo/lighthouse', date: '2026-10-17T19:0' + i + ':00Z', msg: ['Ship offline mode', 'Search works without a connection', 'Cache survives an app restart', 'Retry uploads when the network comes back', 'Export a notebook as Markdown', 'Keyboard shortcuts for every panel'][i] });

const data = {
  year: YEAR, today, generatedAt: new Date().toISOString(), timeZone: 'America/New_York',
  user: { login: 'ada-demo', name: 'Ada Demo', avatarUrl: '', createdAt: '2019-03-01T00:00:00Z', followers: 120 },
  github: { total: days.reduce((a, d) => a + d.contributionCount, 0), hiddenPrivate: 1180, prs: 64, reviews: 31, issues: 22, days },
  repos: repos.map(([name, lang, , priv]) => ({ name, short: name.split('/')[1], private: priv, owner: name.split('/')[0], created: '2025-01-01T00:00:00Z', stars: priv ? 0 : 40, lang, commits: 0 })),
  newRepos: 9, starsOnPublic: 212, commits,
  langs: { TypeScript: 480, Rust: 230, Python: 170, Swift: 130, Shell: 40, CSS: 30 },
  langColors: { TypeScript: '#3178c6', Rust: '#dea584', Python: '#3572A5', Swift: '#F05138', Shell: '#89e051', CSS: '#663399' },
  releases: 23, releaseList: [],
};
mkdirSync(join(here, 'demo'), { recursive: true });
writeFileSync(join(here, 'demo', 'data.json'), JSON.stringify(data));
console.log('demo/data.json written');
