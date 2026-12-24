# Server migration to NestJS

The server moved from a hand-written `node:http` handler to NestJS 12, because the API is expected to grow.
Only the HTTP layer changed: lesson loading, import rules, ZIP handling and messages are the same code.

## Layout (`server/src/`)

| Path | Job |
|---|---|
| `server.ts` | Bootstrap. Still the entry point (`dist/server.js`), so Docker, compose and tests did not change. |
| `app.module.ts` | Root module. |
| `projects-api/` | `ProjectsModule`: controller (routes) and service (list and ZIP caches). |
| `errors.filter.ts` | Turns every error into plain text. |
| `static.ts` | Built front end and SPA fallback. |
| `domain/` | The rules. No NestJS, no `node:fs`, no ZIP format. |
| `domain/project.ts` | Validation and loading, reading through the `ProjectSource` interface; import rules. |
| `domain/yaml-import.ts` | Single-YAML project to the same entries a ZIP has. |
| `domain/project-files.ts` | `ZipEntry`, the final files of a project, the safe-path rule and the import limits. |
| `domain/messages.ts` | Error messages in both languages. |
| `projects.ts` | Disk adapter: `ProjectSource` over a folder, boot loading, template, import. |
| `download.ts` | ZIP format adapter (read and write). |

Dependencies point inwards: `projects-api/` → `projects.ts` / `download.ts` → `domain/`. `domain/` imports nothing outside
itself (only `yaml`).

## Adding a feature

Create a folder with its module, controller and service, and import the module in `app.module.ts`. Put rules in
`domain/`, tested without disk (`server/test/domain.test.js`); controllers only translate HTTP.

## HTTP contract (tested in `server/test/server.test.js`)

- Errors are **plain text**, not Nest's JSON: the front end shows the body as is.
- Import answers 200 (not 201) with the whole project list. Any import failure is 400 in the `Accept-Language`
  language, including a body over 5 MB (the parser's 413 is converted).
- Import requires `Content-Type: application/octet-stream`, else 415. It blocks cross-site requests: do not enable CORS
  without another protection. The body is read as raw bytes.
- Unknown API paths, missing assets and malformed `%xx` answer 404 `Not found`. Other paths return `index.html`.

## Choices

- **CommonJS stays.** NestJS 12 ships as ESM; Node 22.12+ can `require` it, hence `engines` in `package.json`.
- **No `@nestjs/serve-static`:** the previous static handler already did the job, with its path check.
- **No `@nestjs/testing` yet:** the contract tests run the built server. Add it when a service has logic worth
  testing in isolation.

## Small behavior differences

- API routes now ignore letter case and a trailing slash (Express defaults).
- `/api/projects` and `/api/template` answer only GET (and POST for import); other methods get 404.
