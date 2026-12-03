// Turns data.json into wrapped.html, a self-contained story you open in a browser.
// Usage: node build.mjs [--data data.json] [--out wrapped.html] [--open]
import { readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k, def) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : def; };
const dataPath = arg('--data', join(here, 'data.json'));
const outPath = arg('--out', join(here, 'wrapped.html'));
const d = JSON.parse(readFileSync(dataPath, 'utf8'));
const tz = d.timeZone;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const localDate = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: tz });
const localHour = (iso) => +new Date(iso).toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz });
const nice = (ymd) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

// ---- the calendar (GitHub's own count, private work included) ----
const today = d.today || new Date().toLocaleDateString('en-CA', { timeZone: tz });
const days = d.github.days.filter((x) => x.date <= today);
const activeDays = days.filter((x) => x.contributionCount > 0).length;
let best = { len: 0 }, run = 0, start = null;
for (const x of days) {
  if (x.contributionCount > 0) { if (!run) start = x.date; run++; if (run > best.len) best = { len: run, from: start, to: x.date }; }
  else run = 0;
}
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount > 0) current++;
  else if (i === days.length - 1) continue; // today can still be empty
  else break;
}
const months = Array(12).fill(0);
for (const x of days) months[+x.date.slice(5, 7) - 1] += x.contributionCount;
const bestMonth = months.indexOf(Math.max(...months));
const weekdays = Array(7).fill(0);
for (const x of days) weekdays[x.weekday] += x.contributionCount;
const favWeekday = weekdays.indexOf(Math.max(...weekdays));
const bigDay = days.reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a));

// ---- commits (the ones we can see, matched to you) ----
// Leave out automated commits: the same message (numbers aside) 10+ times in one repo, like nightly backups.
const isMerge = (m) => /^merge\b/i.test(m);
const key = (c) => c.repo + '|' + c.msg.replace(/\d+/g, '#');
const seen = {};
for (const c of d.commits) seen[key(c)] = (seen[key(c)] || 0) + 1;
const commits = d.commits.filter((c) => isMerge(c.msg) || seen[key(c)] < 10);
const automated = d.commits.length - commits.length;
const hours = Array(24).fill(0);
for (const c of commits) hours[localHour(c.date)]++;
const peakHour = hours.indexOf(Math.max(...hours));
const lateShare = Math.round((hours.slice(0, 5).reduce((a, b) => a + b, 0) + hours[23] + hours[22]) / Math.max(1, commits.length) * 100);
const bigDayCommits = commits.filter((c) => localDate(c.date) === bigDay.date && !isMerge(c.msg)).map((c) => ({ repo: c.repo.split('/')[1], msg: c.msg }));
const persona = peakHour >= 21 || peakHour <= 4
  ? { name: 'Night owl', line: 'Your best work happens when everyone else is asleep.' }
  : peakHour <= 10 ? { name: 'Early bird', line: 'You ship before most people open their laptops.' }
  : { name: 'Daylight builder', line: 'You keep normal hours, and it shows in the work.' };

const me = d.user.login;
const perRepo = {};
for (const c of commits) perRepo[c.repo] = (perRepo[c.repo] || 0) + 1;
const topRepos = d.repos.filter((r) => perRepo[r.name]).sort((a, b) => perRepo[b.name] - perRepo[a.name]).slice(0, 6)
  .map((r) => ({ name: r.short, owner: r.owner === me ? null : r.owner, private: r.private, commits: perRepo[r.name], lang: r.lang }));
const repoCount = Object.keys(perRepo).length;

const langTotal = Object.values(d.langs).reduce((a, b) => a + b, 0) || 1;
const langs = Object.entries(d.langs).slice(0, 6).map(([name, v]) => ({ name, pct: (v / langTotal) * 100, color: d.langColors[name] || '#888' }));

const STOP = new Set('the and for with from into that this when then than them they their there what your have does dont isnt only also just more less make made adds added uses used keeps over back each every same still once both after before about again where which while being without so not are its was were can now new one two all any but out off our you yes how why who get got has had his her him use set via per let lets feat fix fixes chore docs refactor test tests style perf build merge merged branch pull request remote tracking main dev claude'.split(' '));
const wordCount = {};
for (const c of commits) {
  if (isMerge(c.msg)) continue;
  for (const w of c.msg.toLowerCase().replace(/^[a-z]+(\([^)]*\))?!?:\s*/, '').match(/[a-z][a-z'-]{3,}/g) || []) {
    if (!STOP.has(w)) wordCount[w] = (wordCount[w] || 0) + 1;
  }
}
for (const w of Object.keys(wordCount)) {
  const one = w.endsWith("'s") ? w.slice(0, -2) : w.endsWith('s') ? w.slice(0, -1) : null;
  if (one && wordCount[one]) { wordCount[one] += wordCount[w]; delete wordCount[w]; }
}
const words = Object.entries(wordCount).sort((a, b) => b[1] - a[1]).slice(0, 10);

// Avatar inlined so the share card can be drawn and saved.
let avatar = '';
if (d.user.avatarUrl) try {
  const res = await fetch(d.user.avatarUrl + (d.user.avatarUrl.includes('?') ? '&' : '?') + 's=240');
  avatar = `data:${res.headers.get('content-type') || 'image/png'};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
} catch {}

const S = {
  year: d.year, login: me, name: d.user.name || me, avatar,
  total: d.github.total, hidden: d.github.hiddenPrivate, commits: commits.length, repoCount,
  activeDays, daysSoFar: days.length, streak: best, current,
  months, bestMonth: { name: MONTHS[bestMonth], count: months[bestMonth] },
  weekdays, favWeekday: WEEKDAYS[favWeekday],
  bigDay: { date: nice(bigDay.date), count: bigDay.contributionCount, weekday: WEEKDAYS[new Date(bigDay.date + 'T12:00:00Z').getUTCDay()], commits: bigDayCommits.slice(0, 4) },
  hours, peakHour, lateShare, persona,
  topRepos, langs, words,
  releases: d.releases, newRepos: d.newRepos, prs: d.github.prs, stars: d.starsOnPublic,
  calendar: days.map((x) => x.contributionCount), firstWeekday: days[0]?.weekday ?? 0,
  streakText: best.len ? `${nice(best.from)} – ${nice(best.to)}` : '',
  tz, automated,
};

const html = readFileSync(join(here, 'template.html'), 'utf8').replace('/*__DATA__*/null', JSON.stringify(S).replace(/</g, '\\u003c'));
writeFileSync(outPath, html);
console.log(`wrapped.html: ${S.total} contributions, ${S.commits} commits (${automated} automated left out), ${S.streak.len}-day streak, peak ${S.peakHour}:00, ${persona.name}`);

if (process.argv.includes('--open')) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  execFile(cmd, [outPath]);
}
