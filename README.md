<div align="center">

<img src="docs/logo.svg" alt="CoderType icon" width="160">

# CoderType

**Practice typing code by building a real project, step by step.**

No database and no time limit.

[![GitHub stars](https://img.shields.io/github/stars/CaioSeniuk/CoderType?style=flat-square&logo=github)](https://github.com/CaioSeniuk/CoderType/stargazers)
[![Docker pulls](https://img.shields.io/docker/pulls/caiohseniuk/codertype?style=flat-square&logo=docker&logoColor=white)](https://hub.docker.com/r/caiohseniuk/codertype)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

![Angular](https://img.shields.io/badge/Angular-22-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

<sub>**English** · [Português (Brasil)](docs/readme/README_pt-BR.md)</sub>

<img src="docs/screenshot.png" alt="CoderType: the step on the left; on the right, the editor with the project files, the code to type and the live check" width="1000">

</div>

All you need is [Docker](https://docs.docker.com/get-docker/) (Docker Desktop on Mac and Windows). There are two ways to run it:

| You want to | Go to | Address |
|---|---|---|
| Use the platform | [Use the platform](#use-the-platform) | http://localhost:3000 |
| Change the code and see it live | [Develop](#develop) | http://localhost:4200 |

## Use the platform

Runs the compiled app. Code changes do not show up until you rebuild.

### From the Docker Hub image (no clone)

```sh
docker run -d --name codertype -p 127.0.0.1:3000:3000 -v codertype-projects:/app/imported --restart unless-stopped caiohseniuk/codertype:1.0.2
```

Coming from image `1.0.0`? It used `/app/projects` in `-v`. Keep the same volume name and use the command above: your imported projects stay.

- The `codertype-projects` volume keeps your imported projects.
- Update: `docker pull` the newer version, `docker rm -f codertype`, then `docker run` again with the new tag.
- The image is arm64 only (Apple Silicon Macs). On Intel/AMD, use the cloned repository.

### From the cloned repository

```sh
git clone https://github.com/CaioSeniuk/CoderType.git
cd CoderType
docker compose up --build -d
```

- Stop: `docker compose down`. Imported projects stay in the `projetos` volume. Adding `-v` deletes them.
- Logs: `docker compose logs -f`.
- The port is published on your machine only. Imports have no authentication, so do not expose it to a network.

## Develop

Runs the source code from your folder inside the containers, with live reload. From the cloned repository:

```sh
docker compose -f docker-compose.dev.yml up
```

Open http://localhost:4200. Stop with `Ctrl+C`, or `docker compose -f docker-compose.dev.yml down`.

| You changed | What happens |
|---|---|
| `web/src/` | The browser reloads. |
| `server/src/` | The server recompiles and restarts. |
| `server/projects/` | Run `docker compose -f docker-compose.dev.yml restart server`. |
| A `package.json` | Run `docker compose -f docker-compose.dev.yml restart`. |

Projects imported while developing are written to `server/imported/` in your folder (git-ignored). Do not commit them by accident.

## Create lessons

On the home page, **Add project** accepts a `.zip` or a single `.yml`. The server validates it and, if something is wrong, says where and why.

- **From a zip:** click **Download template**, adapt it (by hand or with an AI; `LEIA-ME-IA.md` explains the rules, in Portuguese) and import it.
- **From one `.yml`:** the whole project in a single file:

```yaml
id: hello-python
name: Hello Python
resumo: A small script, step by step.
description: You write a Python script from scratch.
trilhas:
  - id: python
    name: Python
    area: Script
    etapas:
      - title: First function
        why: Functions organize code.
        explain: Create the function that shows the message.
        checkpoint: The function exists.
        syntax:
          - { term: def, text: Creates a function. }
          - { term: print, text: Shows a text. }
          - { term: '"Hello"', text: A text. }
        files:
          src/hello.py: |
            def hello():
                print("Hello")
```

`resumo` is the short summary, `trilhas` are the tracks and `etapas` are the steps. Each step needs `title`, `why`, `explain`, `checkpoint` and at least 3 `syntax` items. Any text can be bilingual (`title: { en: First step, pt-BR: Primeira etapa }`); the **EN | PT** switch changes the language.

Built-in projects live in `server/projects/<id>/`; imported ones in `server/imported/<id>/` (in the production container, the `projetos` volume). To edit the folders directly, copy `server/projects/_template/`, an annotated example.

## Tests

With Node 22 on your machine:

```sh
cd server && npm test            # lesson loader, template and server
cd server && npm run test:dotnet # compiles the C# lessons (needs the .NET SDK)
cd server && npm run test:finished # builds the finished project, API and site (needs the .NET SDK)
cd web && npm test               # line diff, file tree, indentation, navigation, i18n
cd web && npm run build && npm run test:browser # the lab in Chrome (set CHROME if it is not found)
```

Before a release, `scripts/check-release.sh` runs all of them and also builds and checks the Docker image.

## License

[MIT](LICENSE)
