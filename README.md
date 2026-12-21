# CoderType

> Treine digitação de código montando um projeto de verdade, etapa por etapa, sem banco de dados e sem limite de tempo.

![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Front em Angular (`web/`) e backend em Node + TypeScript (`server/`).

![CoderType: etapa à esquerda, editor de digitação no meio e árvore do projeto à direita](docs/screenshot.png)

## Rodar

Precisa só do [Docker](https://docs.docker.com/get-docker/) (Docker Desktop no Mac e no Windows). Nos dois jeitos o app abre em http://localhost:3000.

### Com o repositório clonado (Docker Compose)

```sh
git clone https://github.com/CaioSeniuk/CoderType.git
cd CoderType
docker compose up --build -d
```

- Parar: `docker compose down` (os projetos importados ficam guardados no volume `projetos`).
- Ver os logs: `docker compose logs -f`.
- Para reconstruir sozinho ao editar o código: `docker compose watch`.

### Só com a imagem do Docker Hub (sem clonar)

```sh
docker run -d --name codertype -p 3000:3000 -v codertype-projetos:/app/projects --restart unless-stopped caiohseniuk/codertype:dev
```

- O volume `codertype-projetos` guarda os projetos importados.
- Atualizar: `docker pull caiohseniuk/codertype:dev`, `docker rm -f codertype` e o mesmo `docker run`.
- A imagem é arm64 (Mac Apple Silicon). Em Intel/AMD, use o repositório clonado.

## Criar lições

Na tela inicial, **Adicionar projeto** aceita um `.zip` ou um único `.yml`. O servidor valida e, se algo estiver errado, mostra onde e o motivo.

- **Pelo zip:** clique em **Baixar template**, adapte (à mão ou com uma IA; o `LEIA-ME-IA.md` explica as regras) e importe.
- **Por um `.yml`:** o projeto inteiro num arquivo só:

```yaml
id: ola-python
name: Olá Python
resumo: Um script pequeno, passo a passo.
description: Você escreve um script em Python do zero.
trilhas:
  - id: python
    name: Python
    area: Script
    etapas:
      - title: Primeira função
        why: Funções organizam o código.
        explain: Crie a função que mostra a mensagem.
        checkpoint: A função existe.
        syntax:
          - { term: def, text: Cria uma função. }
          - { term: print, text: Mostra um texto. }
          - { term: '"Olá"', text: Um texto. }
        files:
          src/ola.py: |
            def ola():
                print("Olá")
```

Cada etapa precisa de `title`, `why`, `explain`, `checkpoint` e ao menos 3 itens em `syntax`. Qualquer texto pode ser bilíngue (`title: { en: First step, pt-BR: Primeira etapa }`); o app troca entre inglês e português pelo seletor **EN | PT**. Os projetos ficam em `server/projects/<id>/` (no Docker, no volume `projetos`). Para editar direto nas pastas, copie `server/projects/_template/`, que é um exemplo comentado.

## Testes

```
cd server && npm test            # carregador das lições, template e servidor
cd server && npm run test:dotnet # compila o C# das lições (precisa do .NET SDK)
cd web && npm test               # comparação, árvore e indentação
```
