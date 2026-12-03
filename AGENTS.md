# Agent instructions

When someone asks for their GitHub wrapped, year in review, or "year unwrapped", follow
[.claude/skills/year-unwrapped/SKILL.md](.claude/skills/year-unwrapped/SKILL.md).

Short version: check `gh auth status` (needs the `repo` scope), run `node fetch.mjs`, make sure the
commits found are really theirs (unlinked emails, loose name matches), run `node build.mjs --open`,
then point them to **Save card** for sharing.

Never commit, upload or publish `wrapped.html` or `data.json`: they contain private repo names and
commit messages.
