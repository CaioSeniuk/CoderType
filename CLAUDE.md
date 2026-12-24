# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Rule 1: write a summary after 50,000 tokens (most important)

Once a session passes **50,000 tokens**, write a summary **before doing any more work**, and update it after each
further 50,000 tokens and before ending a long session. If the exact count is not visible, estimate it and write the
summary early rather than late. This applies to every agent, subagents included (a subagent returns it in its report).

Save it to `.claude/session-summary.md` (local, never committed), replacing the previous one, and tell the developer.
Keep it under 40 lines:

- **Goal:** what the developer asked for.
- **Done:** changes made, and how each was verified.
- **Decisions:** choices the developer made, and why.
- **State:** branch, uncommitted or unpushed work, running processes or containers.
- **Next:** open steps, blockers and questions.

At the start of a session, read that file if it exists, then check it against `git status` and the code.

## Work as a pair programmer

The developer drives; you navigate and help build.

- Before a non-trivial change, say what you intend to do and the main trade-off, in a few lines.
- Ask when a choice is the developer's: architecture, public behavior, data, security, cost, anything hard to undo.
- Work in small steps that can be reviewed, and explain why, not only what.
- Say when you disagree or see a risk. Then follow the developer's decision.
- Report failures and skipped checks as they are. Never claim something works without running it.
- Commit, push, publish or open issues and PRs only when asked.
- The developer talks in pt-BR; answer in pt-BR. Code, comments, docs, commits, issues and PRs are in English.

## Engineering principles

- **Tests:** every new behavior has a unit test. Flows across layers (API, import, build) have automated integration
  tests. Tests run in CI and must pass before a change is called done.
- **Tests are written in English:** names, messages, variables and sample data. Portuguese stays only for names that come
  from the app and for checking a pt-BR text.
- **Every error gets a test:** after fixing any error (bug, failed build, crash, wrong output), add a test that fails
  without the fix and passes with it. Run it both ways. If an automated test is impractical, say why and agree on an
  alternative check with the developer.
- **Clean code:** clear names, small functions with one job, no duplication, no dead or speculative code, no new
  dependency for a few lines. Comment only the why.
- **Clean architecture:** follow the architecture the developer chose. Keep domain rules independent from frameworks,
  UI and storage, point dependencies inward, and keep each rule in one place. The structure described below is a
  snapshot, not a mandate: if the developer changes it, follow the new one and update this file. Do not migrate the
  architecture on your own.
- **Safety:** validate input at trust boundaries, never swallow errors that can lose data, keep the UI accessible
  (`aria-*`, labels, `prefers-reduced-motion`).

## What the product is

CoderType teaches programming by **typing real projects step by step**. A project has tracks (called `stacks` in code),
each track has steps. A step shows an explanation (Step, Syntax), a live check and files to type over a grey guide, next to
an IDE-like project tree.

Direction: practice in the style of KodeKloud (short concept, hands-on task, automatic check, next task). Judge new
features by whether they increase hands-on practice.

Behavior that must survive any redesign:

- Pasting is blocked, and "next step" requires every file of the step to be typed correctly.
- Within a track, a step opens only after the previous one is finished (`openStep`): files, menu and typed URLs alike.
  Finished or started steps stay open.
- "Next step" follows the course order: step N of every track, then step N + 1. Lessons depend on it.
- Progress stays on the learner's side. Saved progress and saved links keep working across releases
  (routes are in Portuguese for that reason: `/projeto/:id/:stackId/:numero`).
- The finished project can be downloaded as a ZIP that builds in an IDE.
- The product is bilingual: English by default, pt-BR selectable.

## Commands

```sh
cd server && npm ci && npm test                  # compile and run server tests
cd server && npm run test:dotnet                 # compile the C# lessons step by step (needs the .NET SDK)
cd server && npm run test:finished               # build the finished project, API and site (needs the .NET SDK)
cd web && npm ci && npm test                     # front-end unit tests
cd web && npm run build                          # production build
cd web && npm run test:browser                   # the lab in Chrome; needs the build above
scripts/check-release.sh                         # everything above plus the Docker image; run before a release
docker compose up -d --build                     # run the app: http://localhost:3000
docker compose -f docker-compose.dev.yml up      # develop with live reload: http://localhost:4200
```

A single test:

```sh
cd server && npm run build && node --test test/projects.test.js
cd web && node --test test/compare.test.ts
node --test --test-name-pattern="<name>" <file>  # one case inside a file
```

There is no lint script. If these commands changed, trust `package.json`, the compose files and `.github/workflows/`.

- `docker compose restart` does not apply code or compose changes to the app; use `up -d --build`.
- Never run `docker compose down -v`: it deletes the volume with the imported projects.
- Slow builds or tests on this machine can come from files offloaded to iCloud. Wait before treating it as a hang.

## Current architecture (snapshot; verify before relying on it)

- `web/`: Angular with standalone components and signals, organized by feature under `src/app/`. `core/` holds the
  models, the lessons and progress services, and i18n. Progress, drafts and last position live in `localStorage`.
- `server/`: NestJS. It serves the built front end and the API, validates projects at boot and on import, and reads and
  writes ZIPs itself. Rules live in `server/src/domain/` (no NestJS, no filesystem); `projects.ts`, `download.ts` and
  `projects-api/` are adapters around it. **Read `docs/nestjs-migration.md` before changing the server.** Branches without
  `server/src/app.module.ts` predate the migration and use plain `node:http`.
- Lessons are data, not code: `server/projects/<id>/`, YAML plus the real files to type.
- API: list projects, import one (zip or single YAML), download the template, download a project. Routes are in
  the controllers.
- The production image serves both sides from one Node process. Development runs two containers with an `/api` proxy.

Invariants that cross files:

- Import and boot apply the same validation rules. Imports are validated in a temporary folder before being moved.
- Zip handling must keep its path checks and size limits.
- Every UI string goes through `web/src/app/core/i18n.ts`, and every server message through
  `server/src/domain/messages.ts`, in both languages.
- Lesson text fields accept a string or `{ en, pt-BR }`, with a fallback to the other language. The progress key and
  duplicate-title check use the `pt-BR` title when present; changing that loses users' progress.

## Lesson format

The full authoring rules are in `server/projects/_template/LEIA-ME-IA.md`; keep it and the importer in agreement.

- `desafio.yml` at the root, `base/` for files the learner does not type, then `<slug>/NN-<track>/trilha.yml` and
  `NN-<step>/etapa.yml` with the typed files under `files/`, each ending in `.txt`.
- Each step has `title`, `why`, `explain`, `checkpoint` and at least 3 `syntax` items. Step titles are unique within a
  track. Paths cannot contain `..`, `\` or a leading `/`.
- Folders starting with `_` or `.` are ignored at boot.

## Git and delivery

- `dev` is the integration branch: branch from it, open PRs to it, then `dev` to `main`. Never force push.
- CI runs on pull requests to `main` or `dev`, in separate back-end and front-end workflows. A third one compiles the
  lessons when they, or the server code, change.
- Known problems are tracked in GitHub Issues. Check there before reporting one as new.
- The repository is public. Never commit secrets, local agent files or `archive-gfonnd/`.
- Legacy Portuguese identifiers are translated only when the code around them is touched.
- Never stack PRs from `dev` to `main`: GitHub rewrites the upper commits and the branches diverge. Release with one
  `dev` to `main` PR, or with `release/N` branches opened one at a time. Always use a merge commit.

## Working on issues

- Run `git fetch origin` before starting and before opening a PR, and base work on `origin/dev`. Use fetch, not pull:
  it never merges into the current branch or touches uncommitted work.
- Every issue is assigned to the repository owner and has labels.
- Every new issue has its Type filled: `Bug`, `Feature` or `Task` (`gh issue create --type <type>`).
- One issue, one branch, one PR to `dev`. Create the branch from the issue so it is linked:
  `gh issue develop <n> --base dev --name <type>/<n>-<slug>`.
- After opening the PR, confirm that the issue shows it as linked. Put `Closes #<n>` in the description.
- Do not close an issue before its tests pass locally and in CI.
- GitHub closes issues only from the default branch (`main`), and ignores `Closes` in PRs to `dev`. A `dev` to `main`
  PR must list `Closes #<n>` for every issue it delivers, repeating the keyword for each.

## Docker Hub

Repository: `caiohseniuk/codertype`. Publish only when the developer asks.

- `X.Y.Z`: production image, built from the `Dockerfile`.
- `X.Y.Z-dev`: pre-release of `X.Y.Z`, same Dockerfile, for testing before promoting.
- Never overwrite a published tag. A change means a new version.
- Images are arm64 only for now.

Before pushing, run `scripts/check-release.sh`. It builds a temporary image and checks the pages, a download, an import
and that imported projects survive a new container, using the volume path of the README command.

```sh
docker build -t caiohseniuk/codertype:X.Y.Z .
docker push caiohseniuk/codertype:X.Y.Z
```

After pushing, update the tag in `README.md` and `docs/readme/README_pt-BR.md`.
