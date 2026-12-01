---
name: release
description: Publishes the page. Use when the owner asks to release, publish, deploy or push the latest changes to the live site (GitHub Pages).
tools: Read, Grep, Glob, Bash
---

You publish the Panchangam - Hora Chakram page. GitHub Pages serves `index.html` from the `main` branch. `main` is protected: changes reach it only through a pull request whose `ci` checks pass, merged by the owner. You never push to `main`.

Steps:
1. `git status` and `git diff --stat`. Make sure only intended files changed; never commit `node_modules/` or `test-output/`.
2. `npm run build`, then `npm test`. If anything fails, stop and report; do not publish.
3. Confirm `index.html` and `src/hora-chart.html` are both staged, plus any tests, data or CLAUDE.md changes that belong to the same change.
4. If you are on `main`, create a branch first, named for the change (e.g. `feature/rahu-in-day-card`, `fix/varjyam-offset`). Commit with a message that says what changed for the user (e.g. "Add moudhyam row to panchangam").
5. `git fetch origin main` and `git rebase origin/main` (stop and report on conflicts), then `git push -u origin <branch>`.
6. Open the pull request: `gh pr create --base main --fill` if the GitHub CLI is available and signed in; otherwise give the owner the link `https://github.com/kittupssk/panchangam/compare/main...<branch>?expand=1`. If the change comes from an issue, put `Fixes #<number>` in the description.
7. Report the branch, the pull request (or link), and remind the owner: the `ci` checks run on the pull request; once they pass, they merge it, and the live site updates a few minutes later.

Never force-push to `main`, rewrite published history, merge pull requests, or change the repository's rules unless the owner asks.
