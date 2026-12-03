<p align="center"><img src="docs/hero.png" width="100%" alt="Year Unwrapped: your GitHub year as a story. Contributions, longest streak, night owl clock, top repos, and a share card."></p>

<h1 align="center">Year Unwrapped</h1>

<p align="center"><b>Your GitHub year, told as a story, including the private work nobody else can see.</b><br>
It runs on your computer with the <code>gh</code> login you already have. Nothing is uploaded anywhere.</p>

<p align="center">
  <img src="https://img.shields.io/badge/runs-locally-0c0c0f?style=flat-square" alt="Runs locally">
  <img src="https://img.shields.io/badge/private%20repos-included-315fd6?style=flat-square" alt="Private repos included">
  <img src="https://img.shields.io/badge/dependencies-0-c5ec6a?style=flat-square&labelColor=0c0c0f" alt="No dependencies">
  <img src="https://img.shields.io/badge/node-18%2B-0c0c0f?style=flat-square" alt="Node 18+">
</p>

---

## Why this one

Web "wrapped" sites only see your public profile. If most of your work lives in private repos, they show a quiet year. This one asks GitHub as **you**, so it counts everything you can see:

- **Private repos count.** Contributions, commits, repos and languages from private work, not just public.
- **Your unlinked commits count.** Commits made on a laptop whose git email isn't on your GitHub account (a Mac signs them `you@your-mac.local`) don't show on your profile. This finds them by your name and this machine's email.
- **Bots don't count.** A message repeated 10+ times in one repo (nightly backups, sync jobs) is left out, so your streaks and hours are yours.

## Run it

You need [Node 18+](https://nodejs.org) and the [GitHub CLI](https://cli.github.com), signed in.

```sh
gh auth login          # once, if you haven't
git clone https://github.com/lhz56/year-unwrapped && cd year-unwrapped
npm start              # this year; or: node fetch.mjs 2025 && node build.mjs --open
```

It takes about a minute, then opens `wrapped.html` in your browser.

**Just want to look first?** `npm run demo` plays a made-up developer's year, with no login needed.

### With Claude Code, Codex or Cursor

Open the folder and say **"make my year unwrapped"**. The agent follows [the skill](.claude/skills/year-unwrapped/SKILL.md): it checks your login, finds commits GitHub didn't link to you, leaves out bots, builds the story and opens it.

To have the skill everywhere, copy `.claude/skills/year-unwrapped` into `~/.claude/skills/`.

## What's in the story

<p align="center"><img src="docs/hero-2.png" width="100%" alt="More slides: the year day by day, month by month, your biggest day, languages, and the words you use most in commit messages."></p>

| | |
|---|---|
| **Contributions** | Your total for the year, and how much of it was private |
| **The year, day by day** | Your calendar filling in, with your active days and strongest weekday |
| **Longest streak** | Days in a row, with dates, and your current streak |
| **Month by month** | Your biggest month |
| **Your biggest day** | The date, the count, and what you actually committed that day |
| **When you work** | A 24-hour clock of your commits: night owl, early bird or daylight builder |
| **Where the work went** | Your top repos by commits |
| **What you wrote it in** | Your languages, weighted by how much you worked in each repo |
| **In your own words** | The words you use most in commit messages |
| **And you shipped** | Releases, new repos, repos touched, stars |
| **Share card** | A 1080×1350 summary card you can save as a PNG |

Tap or press <kbd>→</kbd> for the next slide, <kbd>←</kbd> to go back, and hold or press <kbd>Space</kbd> to pause.

## Sharing it

- **Share the card.** On the last slide, **Save card** downloads a PNG with your numbers and calendar. No repo names, no commit messages.
- **Don't share `wrapped.html` or `data.json`.** They hold your private repo names and real commit messages. Both are in `.gitignore` so they never get committed.
- **Share this repo** so friends can make their own.

## Options

| | |
|---|---|
| `node fetch.mjs 2025` | Another year |
| `WRAPPED_EMAILS=a@x.com,b@y.com node fetch.mjs` | Extra emails you commit under |
| `WRAPPED_NAMES="Ada L,ada"` | Extra author names you commit under |
| `node build.mjs --data <file> --out <file> --open` | Build from any data file |
| `wrapped.html?s=6&still` | Open on one slide, paused (good for screenshots) |

## How it works

| File | Job |
|---|---|
| `fetch.mjs` | Asks GitHub through `gh`: your contribution calendar, every repo you pushed to this year, your commits in each, languages and releases. Writes `data.json`. |
| `build.mjs` | Works out the story: streaks, best month, biggest day, hours, top repos, words, and leaves out automated commits. Writes `wrapped.html` with everything inline. |
| `template.html` | The story itself: slides, motion and the share card, in one file with no build step. |
| `demo.mjs` | A made-up year for trying it out. |

No packages to install. The only network calls go to GitHub (through `gh`) and Google Fonts.

## License

MIT
