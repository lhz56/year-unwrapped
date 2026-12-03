// Collects your year from GitHub through your own `gh` login. Nothing is sent anywhere else.
// Usage: node fetch.mjs [year]   -> writes data.json next to this file
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const YEAR = Number(process.argv[2]) || new Date().getFullYear();
const FROM = `${YEAR}-01-01T00:00:00Z`, TO = `${YEAR}-12-31T23:59:59Z`;

const gh = (args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 28 }));
const gql = (query) => gh(['api', 'graphql', '-f', `query=${query}`]).data;
const rest = (path) => { try { return gh(['api', path]); } catch { return null; } };
function restAll(path) {
  const out = [];
  for (let page = 1; page < 50; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const batch = rest(`${path}${sep}per_page=100&page=${page}`);
    if (!Array.isArray(batch) || !batch.length) break;
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}
const log = (...a) => process.stderr.write(a.join(' ') + '\n');

// 1. Profile and GitHub's own calendar (includes private contributions as counts).
const v = gql(`{viewer{login name avatarUrl createdAt followers{totalCount}
  contributionsCollection(from:"${FROM}", to:"${TO}"){
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    totalPullRequestReviewContributions totalRepositoryContributions restrictedContributionsCount
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount weekday}}}}}}`).viewer;
const me = v.login;
log(`@${me}: GitHub counts ${v.contributionsCollection.contributionCalendar.totalContributions} contributions in ${YEAR}`);

// 2. Every repo you can see that was pushed this year.
const repos = [];
let cursor = null;
do {
  const r = gql(`{viewer{repositories(first:100${cursor ? `, after:"${cursor}"` : ''}, affiliations:[OWNER,COLLABORATOR,ORGANIZATION_MEMBER], orderBy:{field:PUSHED_AT,direction:DESC}){
    pageInfo{hasNextPage endCursor}
    nodes{nameWithOwner name isPrivate isFork createdAt pushedAt stargazerCount owner{login} primaryLanguage{name color}}}}}`).viewer.repositories;
  repos.push(...r.nodes);
  cursor = r.pageInfo.hasNextPage ? r.pageInfo.endCursor : null;
} while (cursor);
const active = repos.filter((r) => r.pushedAt >= FROM && !r.isFork);
log(`${active.length} repos pushed in ${YEAR}`);

// 3. Your commits in them. Many commits aren't linked to an account (a Mac's default email
// is user@hostname.local), so we also match the identities you commit under on this machine.
const gitConfig = (k) => { try { return execFileSync('git', ['config', '--global', k], { encoding: 'utf8' }).trim(); } catch { return ''; } };
const emails = new Set([
  gitConfig('user.email'),
  `${os.userInfo().username}@${os.hostname()}`,
  ...(process.env.WRAPPED_EMAILS || '').split(','),
].map((e) => e.trim().toLowerCase()).filter(Boolean));
const names = new Set([v.name, gitConfig('user.name'), ...(process.env.WRAPPED_NAMES || '').split(',')]
  .map((n) => (n || '').trim().toLowerCase()).filter(Boolean));
const mine = (c) => {
  const a = c.commit.author || {};
  if (c.author?.login === me) { if (a.email) emails.add(a.email.toLowerCase()); return true; }
  return emails.has((a.email || '').toLowerCase()) || names.has((a.name || '').trim().toLowerCase());
};
log(`matching commits by @${me}, ${[...names].join(', ') || 'no names'}, and ${emails.size} email(s)`);
const commits = [];
const perRepo = {};
for (const r of active) {
  const list = restAll(`repos/${r.nameWithOwner}/commits?since=${FROM}&until=${TO}`).filter(mine);
  if (!list.length) continue;
  perRepo[r.nameWithOwner] = list.length;
  for (const c of list) {
    const msg = c.commit.message.split('\n')[0];
    commits.push({ repo: r.nameWithOwner, date: c.commit.author.date, msg: msg.slice(0, 120) });
  }
  log(`  ${r.nameWithOwner}: ${list.length}`);
}

// 4. Languages, weighted by how much you committed to each repo.
const langs = {};
const colors = {};
for (const [name, n] of Object.entries(perRepo)) {
  const bytes = rest(`repos/${name}/languages`) || {};
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  for (const [lang, b] of Object.entries(bytes)) langs[lang] = (langs[lang] || 0) + (b / total) * n;
}
for (const r of repos) if (r.primaryLanguage) colors[r.primaryLanguage.name] = r.primaryLanguage.color;

// 5. Releases you published this year.
let releases = 0;
const releaseList = [];
for (const r of active.filter((r) => r.owner.login === me)) {
  const rel = (rest(`repos/${r.nameWithOwner}/releases?per_page=100`) || []).filter((x) => x.published_at >= FROM && x.published_at <= TO);
  releases += rel.length;
  for (const x of rel) releaseList.push({ repo: r.name, tag: x.tag_name, date: x.published_at });
}

const data = {
  year: YEAR,
  generatedAt: new Date().toISOString(),
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  user: { login: me, name: v.name, avatarUrl: v.avatarUrl, createdAt: v.createdAt, followers: v.followers.totalCount },
  github: {
    total: v.contributionsCollection.contributionCalendar.totalContributions,
    hiddenPrivate: v.contributionsCollection.restrictedContributionsCount,
    prs: v.contributionsCollection.totalPullRequestContributions,
    reviews: v.contributionsCollection.totalPullRequestReviewContributions,
    issues: v.contributionsCollection.totalIssueContributions,
    days: v.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays),
  },
  repos: active.map((r) => ({ name: r.nameWithOwner, short: r.name, private: r.isPrivate, owner: r.owner.login, created: r.createdAt,
    stars: r.stargazerCount, lang: r.primaryLanguage?.name || null, commits: perRepo[r.nameWithOwner] || 0 })),
  newRepos: repos.filter((r) => r.owner.login === me && r.createdAt >= FROM && r.createdAt <= TO).length,
  starsOnPublic: repos.filter((r) => r.owner.login === me && !r.isPrivate).reduce((a, r) => a + r.stargazerCount, 0),
  commits,
  langs: Object.fromEntries(Object.entries(langs).sort((a, b) => b[1] - a[1])),
  langColors: colors,
  releases, releaseList,
};
writeFileSync(join(here, 'data.json'), JSON.stringify(data));
log(`done: ${commits.length} of your commits across ${Object.keys(perRepo).length} repos, ${releases} releases`);
