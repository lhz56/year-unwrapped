---
name: year-unwrapped
description: Make someone's GitHub year into a local, animated story (contributions, streaks, biggest day, hours, top repos, languages, commit words, share card), including private repos, using their own gh login. Use when they ask for their GitHub wrapped, year in review, year unwrapped, git stats for the year, or a shareable card of their year. Runs on their machine; uploads nothing.
---

# Year Unwrapped

Build the person's GitHub year as `wrapped.html`, check that the numbers are really theirs, open it, and help them share it safely.

The scripts live in the repo root (`fetch.mjs`, `build.mjs`, `template.html`). If this skill was copied to `~/.claude/skills` and the repo isn't here, clone `https://github.com/lhz56/year-unwrapped` into a scratch folder first.

## 1. Check the login

```sh
gh auth status
```

- Not signed in: ask them to run `gh auth login`. Never ask for a token in chat.
- The scopes must include `repo`, or private work won't be read. If it's missing: `gh auth refresh -s repo`.
- Node 18+ is required (`node -v`).

## 2. Fetch

```sh
node fetch.mjs            # this year
node fetch.mjs 2025       # another year
```

It prints the identities it matches, then each repo and how many commits it found. Read that output before moving on.

## 3. Check the numbers are theirs

Compare GitHub's total (first line) with the commits found (last line).

- **Very few commits, but a big total:** their commits are probably signed with an email that isn't linked to GitHub. Look at a recent commit in one of their repos:
  `gh api "repos/OWNER/REPO/commits?per_page=5" --jq '.[] | [.commit.author.name, .commit.author.email, (.author.login // "unlinked")] | @tsv'`
  Ask before adding emails that aren't obviously theirs, then rerun with `WRAPPED_EMAILS=a@x.com,b@y.com node fetch.mjs`.
- **Teammates' commits counted:** if a name match is too loose, tell them and drop it.
- Tell them in one line if a large share of their commits are unlinked, and that `git config --global user.email "<their GitHub email>"` fixes it for the future.

## 4. Build and open

```sh
node build.mjs --open
```

It prints the headline: contributions, commits, automated commits left out, streak, peak hour, persona. Messages repeated 10+ times in one repo (backups, sync jobs) are left out of commits, hours, repos and words. Say how many were left out and from where, so the person isn't surprised by a lower count.

To look at one slide yourself, screenshot `wrapped.html?s=<0-11>&still` with a headless browser.

## 5. Tell them what's in it

Give the 3–5 numbers worth knowing (total, streak, biggest day, peak hour, top repo) and how to move through it: tap or → for next, ← for back, hold or Space to pause, **Save card** on the last slide.

## Privacy rules (always)

- `wrapped.html` and `data.json` contain private repo names and real commit messages. Never commit, upload, publish, or paste them anywhere, and never turn them into a hosted page. They are gitignored, so keep it that way.
- To share, they use **Save card** (a PNG with numbers and a calendar, no repo names or messages). Suggest they look at it before posting.
- To let a friend make their own, share this repo, not their output.

## Changing the story

- Copy and slides: `template.html`, in the `slides` array. Each slide has `bg`, `glow`, optional `ms`, and `html`.
- Numbers: `build.mjs` works out everything the template reads (the `S` object).
- Try changes without real data: `npm run demo`.
