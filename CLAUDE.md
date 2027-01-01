# compu.tr — Session Guardrails

Read this before editing, branching, or deploying. Violations here previously caused stale worktrees to overwrite live `ide.compu.tr` assets.

## 1. Git & Branch Discipline

- **Always start from up-to-date `main`:** run `git fetch origin && git status` before editing.
- **One task, one workspace:** do **not** create extra git worktrees or scatter work across multiple branches/sessions unless the user explicitly asks.
- **Clean up immediately if a branch/worktree is ever used:** once merged into `main`, run `git worktree remove <path>` and delete the merged local (and remote) branch.
- **Active branches in this repo:**
  - `main` — production source of truth for `ide.compu.tr`, `learn.compu.tr`, `3d.compu.tr`, and `compu.tr`.
  - `bim` — archived/WIP BIM + `3d/` branch (unpublished). Planning/UX notes live in `.claude/plans-bim-archive/` and `.claude/ux-bim-archive/`.
  - `claude/tengwar-turkish-mode` — draft Turkish Tengwar notes (unpublished).
- **Never** deploy `ide.compu.tr` or `learn.compu.tr` from `bim`, `claude/tengwar-turkish-mode`, or any branch/worktree behind `main`.
- Never `git push --force`. Push `main` when publishing or when the user asks to sync remote.

## 2. Cloudflare Workers Deployment Rules

**Hard rule before every `wrangler deploy`:**
```sh
git branch --show-current                       # must be: main
git fetch origin
git rev-list --count HEAD..origin/main          # must be: 0
```
Never deploy from an isolated or stale worktree.

| Site | Worker | Folder | Pre-deploy check | Deploy command |
| --- | --- | --- | --- | --- |
| `ide.compu.tr` | `compu-ide` | `.` (repo root) | `node --check public/app/embed-term.js public/app/embed-assist.js public/embed.js` *(if `editor/src/` changed, run `cd editor && npm run build` first)* | `npx --yes wrangler@4 deploy` *(runs `python3 scripts/build-site.py`)* |
| `learn.compu.tr` | `compu-learn` | `learn/` | `node --test learn/tests/build.test.mjs && node --check learn/site/learn.js learn/site/stepper.js` | `cd learn && npx --yes wrangler@4 deploy` *(runs `node scripts/build.mjs`)* |
| `3d.compu.tr` | `compu-3d` | `3d/` | Run `3d/tests/` as relevant | `cd 3d && npx --yes wrangler@4 deploy` |
| `compu.tr` | `compu-tr` | `home/` | Verify links | `cd home && npx --yes wrangler@4 deploy` |

### Cache-skew & embed safety
- Returning browsers may briefly pair a cached JS file with newer HTML (or vice versa) around deploys.
- In `public/app/embed-term.js` and `public/embed.js`, **always null-guard** optional DOM elements (`$("todoBtn")`, `$("todoText")`, `$("splitH")`, `$("diff")`) so a mismatch can never throw before `tell({ type: "computr:ready" })`.
- Keep `.cm-cursor, .cm-dropCursor { border-left-color: var(--ed-fg); }` in both `editor/src/editor.js` (rebuilt into `public/runtime/vendor/editor/editor.js`) and `public/embed/embed.css` so dark-theme cursors stay visible.

## 3. Architecture & Lesson ↔ IDE Bridge

- Keep `learn/site/learn.js` and `learn/site/stepper.js` **ES5-compatible** (`var`, `function`, zero dependencies) with full TR/EN parity.
- Preserve the `postMessage` contract between `learn.compu.tr` and `ide.compu.tr`:
  - `computr:ready` (IDE → lesson)
  - `computr:theme` (lesson → IDE)
  - `computr:symbols` (lesson → IDE instant domain glossary hover in `embed-assist.js`, works before Pyodide warms)
  - `computr:jump-todo` (lesson → IDE jump to `# TODO` line)
  - `computr:check` (IDE → lesson exercise pass/fail tracking)

## 4. Pedagogical Standards (`learn/content/`)

- Keep Turkish (`.md`) and English (`.en.md`) twins strictly aligned.
- Write for **first-time learners**: define every variable, formula symbol, and design choice (including randomness/`seed` when used) **before** its first use, with concrete numerical examples rather than abstract jargon.
- Maintain tailored entries under `### Semboller ve değişkenler` / `### Symbols and variables` — these drive both inline prose tooltips and instant IDE hover help.
- Keep exercises focused on the single concept being taught:
  - Put comparison helpers in `yardimcilar.py hidden`.
  - Include `kontrol.py hidden` plus a `step Küçük izi sına` (`Test tiny trace`) button.
  - Use behavioral checklists (not dictated line-by-line code) and end with a `## Deneyin` / `## Try it` challenge.
  - Verify both starter (fails as expected) and solution (passes `kontrol.py` and exact `expect`) in Python before finishing.
