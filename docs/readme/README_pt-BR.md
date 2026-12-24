<div align="center">

<img src="../../docs/logo.svg" alt="Ícone do CoderType" width="160">

# CoderType

**Pratique programação digitando um projeto real, etapa por etapa.**

Sem banco de dados e sem limite de tempo.

[![GitHub stars](https://img.shields.io/github/stars/CaioSeniuk/CoderType?style=flat-square&logo=github)](https://github.com/CaioSeniuk/CoderType/stargazers)
[![Docker pulls](https://img.shields.io/docker/pulls/caiohseniuk/codertype?style=flat-square&logo=docker&logoColor=white)](https://hub.docker.com/r/caiohseniuk/codertype)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](../../LICENSE)

![Angular](https://img.shields.io/badge/Angular-22-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

<sub>[English](../../README.md) · **Português (Brasil)**</sub>

<img src="../../docs/screenshot.png" alt="CoderType: a etapa à esquerda; à direita, o editor com os arquivos do projeto, o código a digitar e a verificação ao vivo" width="1000">

</div>

Você só precisa do [Docker](https://docs.docker.com/get-docker/) (Docker Desktop no Mac e no Windows). Há duas formas de rodar:

| Você quer | Vá para | Endereço |
|---|---|---|
| Usar a plataforma | [Usar a plataforma](#usar-a-plataforma) | http://localhost:3000 |
| Mudar o código e ver o resultado na hora | [Desenvolver](#desenvolver) | http://localhost:4200 |

## Usar a plataforma

Roda o app compilado. Mudanças no código só aparecem depois de um novo build.

### Pela imagem do Docker Hub (sem clonar)

```sh
docker run -d --name codertype -p 127.0.0.1:3000:3000 -v codertype-projects:/app/imported --restart unless-stopped caiohseniuk/codertype:1.0.2
```

Vem da imagem `1.0.0`? Ela usava `/app/projects` no `-v`. Mantenha o mesmo nome de volume e use o comando acima: seus projetos importados continuam lá.

- O volume `codertype-projects` guarda os projetos importados.
- Atualizar: `docker pull` da versão mais nova, `docker rm -f codertype` e `docker run` de novo com a nova tag.
- A imagem é só arm64 (Macs com Apple Silicon). Em Intel/AMD, use o repositório clonado.

### Pelo repositório clonado

```sh
git clone https://github.com/CaioSeniuk/CoderType.git
cd CoderType
docker compose up --build -d
```

- Parar: `docker compose down`. Os projetos importados ficam no volume `projetos`. Com `-v`, eles são apagados.
- Logs: `docker compose logs -f`.
- A porta é publicada só na sua máquina. A importação não tem autenticação, então não exponha o app em uma rede.

## Desenvolver

Roda o código-fonte da sua pasta dentro dos contêineres, com recarga automática. A partir do repositório clonado:

```sh
docker compose -f docker-compose.dev.yml up
```

Abra http://localhost:4200. Pare com `Ctrl+C` ou `docker compose -f docker-compose.dev.yml down`.

| Você mudou | O que acontece |
|---|---|
| `web/src/` | O navegador recarrega. |
| `server/src/` | O servidor recompila e reinicia. |
| `server/projects/` | Rode `docker compose -f docker-compose.dev.yml restart server`. |
| Um `package.json` | Rode `docker compose -f docker-compose.dev.yml restart`. |

Os projetos importados durante o desenvolvimento são gravados em `server/imported/`, na sua pasta (ignorada pelo git). Não faça commit deles por engano.

## Criar lições

Na página inicial, **Adicionar projeto** aceita um `.zip` ou um único `.yml`. O servidor valida o arquivo e, se algo estiver errado, diz onde e por quê.

- **Com um zip:** clique em **Baixar modelo**, adapte (à mão ou com uma IA; o `LEIA-ME-IA.md` explica as regras) e importe.
- **Com um único `.yml`:** o projeto inteiro em um só arquivo:

```yaml
id: ola-python
name: Olá, Python
resumo: Um script pequeno, etapa por etapa.
description: Você escreve um script Python do zero.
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
          - { term: '"Hello"', text: Um texto. }
        files:
          src/hello.py: |
            def hello():
                print("Hello")
```

`resumo` é a descrição curta, `trilhas` são as trilhas e `etapas` são as etapas. Cada etapa precisa de `title`, `why`, `explain`, `checkpoint` e pelo menos 3 itens em `syntax`. Qualquer texto pode ser bilíngue (`title: { en: First step, pt-BR: Primeira etapa }`); o seletor **EN | PT** muda o idioma.

Os projetos que já vêm com o app ficam em `server/projects/<id>/`; os importados, em `server/imported/<id>/` (no contêiner de produção, o volume `projetos`). Para editar as pastas diretamente, copie `server/projects/_template/`, um exemplo comentado.

## Testes

Com o Node 22 na sua máquina:

```sh
cd server && npm test            # carregador de lições, modelo e servidor
cd server && npm run test:dotnet # compila as lições de C# (precisa do SDK do .NET)
cd server && npm run test:finished # compila o projeto final, API e site (precisa do SDK do .NET)
cd web && npm test               # comparação de linhas, árvore de arquivos, indentação, navegação, i18n
cd web && npm run build && npm run test:browser # o laboratório no Chrome (defina CHROME se ele não for encontrado)
```

Antes de uma versão, `scripts/check-release.sh` roda todos eles e também monta e confere a imagem Docker.

## Licença

[MIT](../../LICENSE)
