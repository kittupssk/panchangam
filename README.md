# Panchangam - Hora Chakram

A Telugu panchangam and daily hora chart, calculated in the browser to match Rajahmundry reference data. Live on GitHub Pages from `index.html`.

## Working on it

```
npm install
npx playwright install chromium
npm run build      # src/hora-chart.html -> index.html
npm test           # build check, accuracy vs the reference data, UI and paste tests
```

Edit `src/hora-chart.html`, never `index.html`. Project rules for people and for Claude are in [CLAUDE.md](CLAUDE.md).

## Claude Code agents

Defined in `.claude/agents/`:

| Agent | Use it for |
|---|---|
| `panchang-calc` | Any calculation: tithi, nakshatra, yogam, karanam, varjyam, Rahu kalam, moudhyam, offsets |
| `telugu-ui` | Layout, styling, Telugu/English wording, mobile and desktop |
| `qa-tester` | Independent testing and screenshot review after a change (reports, does not fix) |
| `release` | Build, test, commit and push to the live site |

Open the folder in Claude Code (`claude`), then describe the change. Claude picks the right agent, or name one: "Use the qa-tester agent to check the 10-day section on mobile", or type `@` and choose it.

## Working from GitHub issues

1. Raise an issue with the **Wrong value** or **New feature** template.
2. Add the label **agent** (or comment `@claude …`). Claude picks it up on GitHub, makes the change on a branch, runs the tests and reports back on the issue.
3. Review the pull request (the `ci` check shows the test results; screenshots are under the run's artifacts) and merge it. The live site updates a few minutes later.

Setup (once): install the Claude GitHub App on this repository, and add the repository secret `CLAUDE_CODE_OAUTH_TOKEN` (create it with `claude setup-token`).
