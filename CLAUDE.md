# Old Skies: working rules

Read PROMPT.md for the spec, docs/geometry.md for the maths and docs/history.md for the facts.

## Never break these

1. Planets stay pinned to their real positions in all four views. Only the machinery changes.
2. No history claim appears in the app unless it is in docs/history.md. Resolve any **check** first.
3. Anything exaggerated or fitted says so on screen.
4. Location stays on the device. No analytics, accounts or API keys.

## Commits

- One logical change per commit: a function with its test, one component, one fix, one doc edit.
- `npm run build`, `npm test` and `npm run verify` pass before each commit, once they exist.
- Messages say what changed, e.g. `feat(ptolemy): draw epicycle for outer planets`.
- Commit as each piece is finished and push after each milestone. Don't save up one big commit.
- No filler: no empty commits, whitespace churn, split-up sentences or altered dates.
- For each milestone, open a GitHub issue, work on a branch, open a PR and merge with a **merge commit**, not a squash.

## Style

TypeScript, strict. Small files. Pure maths in `src/astro` with tests, drawing in `src/scene`, interface in `src/ui`.
The owner is new to coding: after each milestone, explain in plain English what was built and how to try it.
