# Contributing to orga-drone

Thanks for helping improve this local drone media library. Contributions of code, docs, translations, and bug reports are welcome.

## Before you start

- Search [existing issues](https://github.com/Magehawks/orga-drone/issues) to avoid duplicates.
- For larger changes, open an issue first so we can align on scope.
- Keep changes focused — small PRs are easier to review.
- Never commit secrets, `.env` files, private media, SRT files, flight logs, or
  screenshots with people, homes, or precise locations. Tests and docs use
  synthetic fixtures or the existing sanitized samples.

## User needs

To describe a concrete problem — your own, or one you observed elsewhere — use the **User need** issue template.

- **Direct feedback** is about your use of Orga Drone.
- **External research** is evidence about someone else's pain point. It is not a feature request from that person.

Do not attach photos, videos, flight logs, or screenshots that show people, homes, or precise locations. Opening a user-need issue does not add a public roadmap item.

Labels, the monthly triage, and how accepted work is linked to release notes: [`docs/USER_NEEDS.md`](docs/USER_NEEDS.md).

## Development setup

Requirements: **Python 3.11+**. Node **22.13+** is optional for running the
application and required only for the JavaScript checks.

```bash
git clone https://github.com/Magehawks/orga-drone.git
cd orga-drone
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
pip install -e ".[dev]"
cp .env.example .env   # optional
python -m orga_drone
```

See [`docs/user/`](docs/user/) for usage, [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
for the current technical shape, and [`packaging/README.md`](packaging/README.md)
for Windows builds.

## Find your area

| Change | Start here |
|---|---|
| Library scan, metadata, flows, sessions | `scan/`, `parse/`, `group/`, `db/` |
| Browse, filters, detail page | `app.py`, `templates/`, `static/js/browse.js`, `static/js/detail-*.js` |
| Studio timing, cut, speed, repeat | `studio_cut.py`, `studio_speed.py`, `studio_transition.py`, `studio_estimate.py` |
| Studio color, LUT, HSL, wheels | `studio_image.py`, `studio_hsl.py`, `studio_color_wheels.py`, `studio_lut.py` |
| Studio preview and playback proxy | `studio_preview_frame.py`, `studio_playback_proxy.py` |
| Studio export | `studio_export.py`, `export/` |
| Studio frontend / inspector / timeline | `static/js/studio.js`, `templates/studio.html`, `docs/STUDIO_MODULES.md` |
| Desktop shell and Windows packaging | `desktop.py`, `packaging/` |
| UI strings | `src/orga_drone/locales/`, template `data-*` messages |
| Tests | `tests/`, `tests/js/` |

Coding agents should read [`AGENTS.md`](AGENTS.md) first. The Studio frontend
target modules and dependency rules are in
[`docs/STUDIO_MODULES.md`](docs/STUDIO_MODULES.md).

## Marketing videos

Local trailer generation lives in [`marketing/`](marketing/README.md). It records
the real UI against an isolated demo library and is not part of default CI.
Regenerate with `python marketing/generate.py`.

## Tests

Select local checks by risk using [`docs/PR_E2E.md`](docs/PR_E2E.md).
The full Python suite is available from the repo root when appropriate:

```bash
pytest
```

Add or update tests when you change parsing, indexing, search, API, or Studio
behavior. Python tests live under `tests/`; JavaScript module tests live under
`tests/js/` and are run by `npm run test:js`.

### Manual check: Browse memory (large libraries)

Browse paginates media cards (default 48 per page) and unloads off-screen
thumbnails in `static/js/thumbs.js`. After changing Browse DOM or thumbnail
loading, verify manually when possible:

1. Open a library with hundreds+ of items in the desktop WebView2 shell (or browser).
2. Open **Browse**, scroll the first page, then move through several pages.
3. In Task Manager, watch the **WebView2 / msedgewebview2** process (not only Python):
   memory should plateau near a page’s worth of decoded thumbs, not climb linearly
   through the whole library as you keep paging/scrolling.
4. Leave Browse for the Dashboard; DOM/images for that page should be released.
5. Confirm filters/sort still work and thumbs reappear when scrolling back into view.

This is best-effort (Chromium may keep HTTP cache entries); the hard guarantee is
bounded DOM size via pagination.

## Quality checks (local and CI)

Pull requests run GitHub Actions CI (`CI` workflow, Python 3.12 and Node 22) with four jobs. Packaged Windows E2E and Main admission additionally run
on PRs targeting `main`; see [`docs/PR_E2E.md`](docs/PR_E2E.md).

Python:

```bash
ruff check .
mypy src packaging/itch_channel.py packaging/windows_third_party.py packaging/main_admission.py packaging/packaged_e2e.py packaging/e2e/windows_e2e.py
pytest tests/test_pairing_spike.py tests/test_pairing_security_baseline.py -q --tb=short
pytest --ignore=tests/test_pr_journey_smoke.py
pytest tests/test_pr_journey_smoke.py
python scripts/run_regression_gates.py
```

The pairing commands are the mandatory **Pairing security baseline** (ADR 0032 credential model only; #273 production pairing stays gated on ADR 0033). `pytest tests/test_pr_journey_smoke.py` is the **App journey smoke** check (synthetic photo, temporary data directory). `python scripts/run_regression_gates.py` is the curated **Creator regression gates** suite (#275/#283/#284). A local `pytest` still runs the journey file with the rest of the suite. Details: [`docs/PR_E2E.md`](docs/PR_E2E.md) and [`docs/REGRESSION_GATES.md`](docs/REGRESSION_GATES.md).

JavaScript (Node 22.13+):

```bash
npm ci
npm run lint:js
npm run format:check
npm run test:js
```

`npm run check:js` runs all three JavaScript checks. The current lint and format scope is new modules under `src/orga_drone/static/js/studio/` and `tests/js/**/*.test.js`. The legacy `studio.js` monolith stays out of scope until it is split. New modules use ES modules; no bundler is required.

`npm audit` may report moderate advisories in the dev-only ESLint dependency tree (currently `minimatch`). They do not affect the shipped application, which has no npm runtime dependencies. Do not run `npm audit fix --force`; it would downgrade ESLint across major versions.

Install the Python tooling locally via `pip install -e ".[dev]"` (configuration in `pyproject.toml`). Install the JavaScript tooling via `npm ci` (configuration in `eslint.config.js` and `.prettierrc.json`).

Windows release candidates are a separate **Windows release** workflow
(manual dispatch or a `vX.Y.Z` tag). It does not run on pull requests and it
does not publish a public release. Procedure, checksum, draft approval, and
rollback: [`packaging/README.md`](packaging/README.md).

Python tooling uses the Ruff E4/E7/E9/F lint baseline and MyPy configuration in
`pyproject.toml`. There is no mandatory Python formatter gate. Match touched code;
do not add a formatter rollout or broad lint expansion to an unrelated change.
Runtime Python is 3.11+; CI/type checking uses 3.12. The explicit CI MyPy command
above includes packaging targets not listed in the default `mypy` files setting.

## Architecture and refactoring rules

- Prefer cohesive modules in existing package areas; no arbitrary Python file-size
  cap or mandatory abstraction layer. Do not add a generic
  `utils/` bucket or a new top-level framework.
- New Studio frontend modules use ES modules and follow
  [`docs/STUDIO_MODULES.md`](docs/STUDIO_MODULES.md): one responsibility per
  module, explicit imports, no cross-module DOM writes.
- Do not add a bundler, React/Vue/Svelte, or a TypeScript migration.
- Do not change the SQLite schema or `effect_settings` shape without an ADR and
  migration plan.
- Keep source media and existing projects compatible. Studio and exports are
  additive references.
- Do not mix refactoring with feature work. Behavior-neutral extraction PRs say
  so in the summary and name their regression checks.
- Playback, proxy/cache, audio sync, and export color-order code need a
  dedicated issue and a regression plan before structural changes.

## Pull requests

1. Branch from latest `develop` and target `develop` for normal development PRs.
2. Implement the approved issue/task and keep commits readable.
3. Update docs and DE/EN strings when applicable.
4. Run risk-based local checks and fill in actual evidence in the PR template.
5. Obtain independent ChatGPT GitHub PR review; correct findings and obtain
   renewed review after material changes. All applicable CI must pass before merge.

The [canonical workflow](docs/AGENT_WORKFLOW.md) separates periodic Product Owner
DJI/edit/export testing from routine merges. Merge execution still needs explicit
human authorization; release approval remains human-controlled. Existing main
admission and packaged validation requirements are unchanged.

**Style:** Match existing code in the touched files — naming, typing, and structure. No drive-by refactors in the same PR unless required.

**Refactoring / maintenance PRs:** state that the change is behavior-neutral,
name the public interface or module boundary being introduced, list the
regression tests, and describe how to roll the PR back. Do not mass-format
legacy files.

**i18n:** UI strings use JSON + `.po` locales under `src/orga_drone/locales/`. Add or update both DE and EN when you change user-visible text.

## What we are looking for

- DJI / generic media metadata parsers
- Bug fixes with a clear repro
- Tests and docs
- Translations (new locale files welcome)

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). Be respectful in issues and reviews.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

**DRAFT — not in effect.** [ADR 0024](docs/decisions/0024-licensing-model-proposal.md) proposes a future model for official Windows builds. That proposal is not adopted. Contributions are still accepted under MIT. Published tags `v1.1.0` through `v2.0.0` stay MIT.
