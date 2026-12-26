---
name: upgrade-game-model
description: "Run cpk-ui's full upgrade pass after a new AI model ships: check Expo, React Native and dependency versions, re-read every component, script and guide, prove and fix defects, repeat until two rounds are clean, then merge and release. Use when asked for upgrade-game-model, when a new model is out, or to go over the whole repository again."
---

# Upgrade Game Model

A stronger model finds defects the previous one missed. Run this once per new
model over the whole repository, not a diff. The name is shared with the
maintainer's other projects; there is no game or model code here to look for.

Finished means proven fixes, merged and released to npm, with the repository on a
clean, up-to-date `main` and no branches left over. A list of ideas is not
finished. `$loop-enhance` is the other pass: it uses the project as its users do,
at any time.

## Authority

Invocation authorizes edits, commits, one topic branch, one PR, its squash merge
when every check is green, and the npm release in section 7. Keep working through ordinary
choices and record them in the PR. These still need the maintainer:

- a breaking change to the public API: `scripts/public-api.json` records it, and
  `docs/VERSIONING.md` says what may change when;
- a new component, a new peer dependency, or a new default look;
- announcements, new issues, and work that belongs to someone else's open PR.

## 1. Take Stock

1. `git status`, stashes and branches first. Someone may be halfway through
   something: do not delete, stash or commit work you did not make, and use a
   separate worktree when the checkout holds any. Then fetch and create a
   `chore/<kebab-case>` branch from `origin/main`.
2. Read `README.md`, `CONTRIBUTING.md`, `docs/VERSIONING.md` and `docs/SUPPORT.md`, `.github/workflows` and the last release notes. They outrank
   this file where they disagree; then correct this file.
3. Read the previous pass: merged PRs whose body names this skill, with what they
   left open. Then open issues, open PRs, security alerts and failed runs on
   `main`. A macOS job that never got a runner is not a defect.
4. Run the checks in section 6 and keep the results. Fix what already fails first.
   A check that cannot run here is unverified, not passed.

## 2. Check Versions

Read the vendors' own release notes since the version in the repository. A search
summary or memory is not a source.

| What | Declared in |
| --- | --- |
| Expo SDK, React Native, React | `package.json`, `docs/SUPPORT.md`, the matrix in `.github/workflows/ci.yml`, `examples/consumer` |
| kstyled, babel-plugin-kstyled | `package.json` |
| Reanimated, Worklets, Gesture Handler, SVG, FlashList | peer dependencies in `package.json` |
| TypeScript, ESLint, Jest, Storybook, Playwright | `package.json` |
| Bun, Node, GitHub Actions | `package.json`, `.github/workflows` |

For each: current version, latest stable, what it breaks, and one decision.

- **Take it** when users keep their minimum versions and all checks pass. Change
  the pin, lock file, CI, examples and guides together.
- **Ask first** when it raises a user's minimum version, or is a new major of
  something users see. Prepare the migration note.
- **Hold it** when something upstream blocks it, and name the blocker beside the
  pin. Check every existing hold: the blocker may be gone.

Run `bun outdated` and `bun audit`. Dependabot alerts are off here, so an empty
security tab proves nothing.

## 3. Audit

Give one independent read-only auditor each area, all at once, with the commit but
not your suspicions. Where the host has no subagents, take them one after another.

| Area | Look for |
| --- | --- |
| `src/components/uis`, first half by name | States that never finish, races, props that change while in use, focus, names and roles, right-to-left |
| `src/components/uis`, second half by name | The same |
| `src/components/modals`, providers, hooks, utils | Stacked dialogs, focus return, back button, unmount during an animation, renders that reach everybody |
| Types and package shape: `lib/package.json`, `scripts/sync-exports.js`, `scripts/public-api.json` | A type that lies, an import path that fails, a peer that is not declared |
| Docs: README, `docs`, `src/docs`, stories | A step or example that does not work as written |
| CI and tooling: `.github`, `scripts`, `perf`, `e2e`, tests | A check that cannot fail, a test that passes with the source broken, dead files |

Ask for defects with proof: `file:line`, the exact steps that trigger it, the wrong
result, why no other guard prevents it, the smallest fix and the test to add. "No
defects found" is a valid result. Also ask them to break the source on purpose:
tests that still pass are too weak.

Check every finding yourself. Drop what cannot be reproduced, what the docs state
as a decision, and matters of taste. A bug in one place is usually a class:
every component with the same pattern, all three platforms, and both kstyled paths (compiled and runtime).

## 4. Fix

- Write the test first and see it fail on the old code. For code no test reaches,
  record what you ran instead.
- Fix the cause with the smallest change that keeps the public API. Check that a
  fix does not undo something done on purpose (`git log -S`).
- Subagents leave changes uncommitted. Read the whole diff yourself; their report
  is not proof.
- Improve as well as repair: clearer errors, shorter guides, missing tests, dead
  files removed after a search proves nothing uses them. Skip a change that nobody
  would notice.

## 5. Repeat Until Clean

After each batch rerun the checks for the touched paths and audit again with fresh
auditors, since one that saw the first version defends it. Change the angle each
round:

1. each area from the files;
2. the complete diff, only for what it removed, narrowed or broke;
3. flows across components: a form inside a sheet inside a dialog, a list whose data changes during a drag, a theme switch while something is open;
4. an app on the previous release and the oldest supported Expo SDK, with this build installed;
5. the PR's own claims, each proven again at the head commit.

Stop after two consecutive full rounds with nothing to fix. Do not invent findings
to fill them.

## 6. Checks

```sh
bun install --frozen-lockfile
bun run lint && bun run tsc
bun run deps:check && bun run check-peer-deps && bun run components:check && bun run storybook:check
bun run test             # compiled styles
bun run test:runtime     # the same tests with styles parsed at runtime
bun run build && bun run e2e-smoke
bun run consumer-smoke   # the packed package in a real Expo app; --expo <sdk> for another SDK
bun run storybook:build && bun run a11y:audit
```

`a11y:audit` and `consumer-smoke` need `bunx playwright install chromium` once.

Then use it: the changed components in Storybook in a browser, on one iOS simulator
and on one Android emulator, and the packed package in a new Expo app.

## 7. Ship

Before the merge, in the PR:

- For a release: the version bump, `CHANGELOG.md` and `docs/releases/<version>.md`.
- kstyled is released before cpk-ui. If it is about to release, wait for it.
- Correct this file where the run showed a wrong or missing step. What only shows
  after the merge gets a small PR of its own.

Then:

1. Open one PR and name this skill in its body, so the next pass finds it. List the
   fixes by effect on a user, the version table, and what stays unverified.
2. When the checks are green, read the review comments and fix the real ones. If
   the review bot is rate limited, say so and read the diff once more yourself.
3. Squash merge with `--delete-branch` and `--match-head-commit <sha>`. Never skip
   hooks and never turn on auto-merge.
4. When nothing changed that users install, skip the release and go to section 8.
5. Otherwise run `publish.yml` with `tag=latest`: first `dry_run=true`, then `false`.
6. Confirm it from outside: `npm view cpk-ui version`, and https://ui.crossplatformkorea.com.
   npm can show the old version for several minutes: look for `+ cpk-ui@<version>` in
   the log before you suspect a failure, and never publish twice.
7. expo-template-cpk uses cpk-ui. Say in the report when it has to follow.

## 8. Finish

1. Close your own or a bot's PRs that the merge replaced, and issues that the release
   fixed, each with a short comment that names the version. Somebody else's PR is the
   maintainer's decision.
2. Delete this pass's branch here and on GitHub. Delete another leftover branch only
   when its tip now is the head commit of its merged PR
   (`gh pr view <branch> --json state,headRefOid`). Leave every other one and name it
   in the report.
3. Stop the servers, simulators and browser tabs you started, and remove temporary
   folders and your worktree. Return to `main` and fast-forward it: `git status` is
   clean and `HEAD` equals `origin/main`. A checkout that held someone's work before
   you came stays exactly as it was; say so in the report.
4. Report in the language of the request: what got better and why it matters,
   the released version with its link, what was not verified, and what waits for a decision.

## Lessons

- **The `compare` check fails on every visual change.** Open its report
  (`gh run download <run> -n visual-report`). If only the intended parts changed, add
  the `🎨 design` label.
- **Two test runs, two compilers.** `test` and `test:runtime` find different bugs. Under
  load tests hit their time limit: rerun those before you look for a cause.
- **Yoga is not CSS.** Measure `flex` changes on a device or simulator, not only on web.
- **React Native 0.89 has its types only in `exports`.** With `moduleResolution: node`
  they are silently `any`. Use `bundler`.
- **Never edit `bun.lock` by hand or stop `bun install` halfway.** Half a `node_modules`
  looks like failing tests.
- **Use the packed package.** Tests import `src`; users get `lib`.
