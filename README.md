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

- `-v codertype-projetos:/app/projects` guarda os projetos importados num volume, então eles continuam lá ao recriar o container.
- Parar e iniciar: `docker stop codertype` / `docker start codertype`.
- Atualizar para a imagem mais nova: `docker pull caiohseniuk/codertype:dev`, depois `docker rm -f codertype` e o mesmo `docker run` de cima (o volume mantém os projetos).
- A porta 3000 ocupada? Troque o lado esquerdo: `-p 8080:3000` e abra http://localhost:8080.
- A imagem `dev` foi gerada num Mac com Apple Silicon (arm64). Em máquina Intel/AMD (x86), use o jeito com o repositório clonado.

## Como funciona

Tela inicial → escolha o projeto → na lateral, cada trilha tem uma lista de etapas (hoje 10, e o .NET tem 11). Cada etapa mostra o código para digitar (o texto cinza é o que falta escrever) e, no painel da esquerda, abas **Etapa** (explicação e o que o projeto terá ao final), **Sintaxe** (cada item explicado) e **Erros** (só aparece quando há erros). Você digita livremente, colar é bloqueado e o progresso (✓, guardado pelo título da etapa) fica no `localStorage`. **Próxima etapa** só avança se o código digitado em todos os arquivos da etapa estiver correto; senão a aba Erros mostra o que corrigir (a árvore e as setas ← → navegam sem essa regra).

Na barra da direita, a seção **Projeto** mostra as pastas do projeto como numa IDE: arquivos já feitos em cinza, os da etapa aberta em amarelo e os que ainda virão em itálico. Clicar num arquivo abre a etapa em que ele é digitado (a mais recente até a etapa atual; se ainda não chegou lá, a primeira em que aparece). O .NET segue Repository + Service: `Models/` (dados), `Data/` (EF), `Repositories/` (acesso ao banco), `Services/` (regras) e `Endpoints/` (rotas).

Na barra da direita, a seção **Etapas** mostra só o projeto aberto, e no pé da barra o botão **Baixar projeto completo (.zip)** entrega o projeto no estado final do curso (a versão mais recente de cada arquivo, na ordem do curso) mais os arquivos-base, pronto para abrir numa IDE e compilar. O ZIP não existe na tela inicial, onde nenhum projeto está aberto.

Atalhos:

- <kbd>Ctrl</kbd> + <kbd>`</kbd> mostra/esconde o painel da esquerda (o botão ▤ da barra do arquivo faz o mesmo).
- <kbd>Shift</kbd> + <kbd>Esc</kbd> liga/desliga o modo foco (só o código).
- <kbd>Tab</kbd> insere 4 espaços e <kbd>Esc</kbd> tira o foco do campo de digitação.
- O botão de olho da barra do arquivo esconde/mostra o texto cinza do que falta digitar, para treinar de memória.

O que você digitou em cada arquivo também é salvo como rascunho (volta ao recarregar ou ao trocar de arquivo/etapa); "Repetir arquivo" apaga o rascunho e, ao concluir a etapa, os rascunhos dela somem e fica só o ✓. O rascunho vale por navegador (e por endereço: `localhost` e `127.0.0.1` guardam separado): limpar os dados do site apaga tudo. Ao reabrir, o cartão do projeto mostra "Continuar de: ..." e leva à etapa onde você parou; na árvore, ✎ marca etapas com rascunho e ✓ as concluídas.

Projeto atual: **Loja Tecla** (.NET + Entity Framework + TypeScript + Angular). Faça a mesma etapa em todas as trilhas antes de passar para a seguinte. Precisa de .NET SDK 10 e Angular CLI 22.

## Editar ou criar lições

Um desafio é uma pasta em `server/projects/<id>/` com **arquivos YAML** para o texto e **arquivos reais** para o código. Serve para qualquer linguagem, framework ou formato de projeto: o CoderType só pede a estrutura abaixo. O back-end lê tudo ao iniciar e entrega em `/api/projects`.

**Para criar um desafio, copie `server/projects/_template/`** (um desafio de exemplo, todo comentado) e troque o conteúdo. Pastas que começam com `_` ou `.` são ignoradas.

Sem mexer em pastas, para criar um projeto sobre o assunto que você quiser:

1. Na tela inicial, clique em **Baixar template** e guarde o `.zip`.
2. Mande o `.zip` para uma IA (ou edite à mão) e peça o tema: "adapte este template para um desafio de `<assunto>`". O `LEIA-ME-IA.md` dentro do zip já explica a estrutura e as regras para ela.
3. Antes de importar, confira a lista do zip (`unzip -l arquivo.zip`): o `desafio.yml` tem de estar na raiz (ou dentro de uma única pasta raiz), sem pastas `trilhas/` ou `etapas/`, e os arquivos de código terminam em `.txt`.
4. Na tela inicial, clique em **Adicionar projeto** e escolha o `.zip`. O servidor valida com as mesmas regras do carregamento e, se algo estiver errado, mostra o arquivo e o motivo. Corrija e importe de novo.

Também dá para importar o projeto inteiro num **único `.yml`** (bom para pedir a uma IA). **Adicionar projeto** aceita o arquivo, e o servidor monta as pastas e valida com as mesmas regras do zip. Trilhas e etapas seguem a ordem da lista, e o código vai em `files`, com o caminho de cada arquivo apontando para o conteúdo:

```yaml
id: ola-python
name: Olá Python
resumo: Um script pequeno, passo a passo.
description: Você escreve um script em Python do zero.
base:                       # opcional: arquivos que o aluno não digita
  README.md: |
    # Olá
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

Os projetos importados ficam em `server/projects/<id>/`. No Docker ficam no volume `projetos`, que sobrevive a `docker compose up --build`; só `docker compose down -v` apaga.

```
server/projects/<id>/
  desafio.yml                          id, name, resumo, description
  base/                                arquivos do projeto que o aluno não digita (opcional), com .txt no fim
  <nome-do-desafio>/                   nome do projeto em minúsculas e com hífens ("Loja Tecla" -> loja-tecla)
    01-<trilha>/
      trilha.yml                       id, name, area (grupo da barra lateral)
      01-<etapa>/
        etapa.yml                      title, why, explain, checkpoint, syntax, files (e run, opcional)
        files/<caminho real>.txt       o código que o aluno digita
```

- `base/` guarda o que faz o projeto compilar mas não é lição: `api/api.csproj`, `web/package.json`, `angular.json`, README, `.gitignore`... Os arquivos entram no ZIP do download com o caminho que têm em `base/` (sem o `.txt`), e um arquivo de lição com o mesmo caminho sobrescreve o da base. O nome de projeto "Base" não pode ser usado (a pasta é reservada).
- **Trilha** é só um agrupamento de etapas: pode ser uma linguagem, um framework, "Banco de dados", "Testes"... O curso segue a etapa 1 de todas as trilhas, depois a 2, e assim por diante.
- A ordem de trilhas e etapas vem do **prefixo numérico** das pastas (`01-`, `02-`...). O número de etapas por trilha é livre (mínimo 1).
- `files` em `etapa.yml` lista os caminhos, na ordem em que aparecem para o aluno (`api/Services/Etiqueta.cs`, sem o `.txt`). No disco cada arquivo leva **`.txt` no fim** (`Etiqueta.cs.txt`): assim nenhuma ferramenta (editor, `dotnet`, `tsc`) trata as lições como código do próprio CoderType. Cada caminho da lista precisa existir em `files/`, e nada em `files/` pode ficar fora da lista nem sem o `.txt`.
- O caminho (ex.: `api/Services/ProdutoService.cs`) define a árvore da barra da direita: escreva o mesmo caminho nas etapas que refazem o arquivo. Texto que não é caminho (como `terminal.sh`, só comandos) não entra na árvore.
- Cada etapa precisa de `title`, `why`, `explain`, `checkpoint` e ao menos 3 itens de `syntax`, todos como **texto**. Em YAML, valores como `true`, `null` ou `10` viram outro tipo: coloque entre aspas. Títulos não podem se repetir dentro da trilha (o ✓ e o rascunho usam o título).
- Lição mal formada impede o servidor de iniciar e o erro diz a pasta, a trilha e a etapa. Depois de editar: `docker compose up --build -d` (ou `docker compose watch`).

## Testes

```
cd server && npm test            # carregador das lições, template e servidor
cd server && npm run test:dotnet # compila o C# das lições a cada etapa (precisa do .NET SDK; ~15 s). Para conferir o ZIP de verdade, extraia o download numa pasta limpa e rode `dotnet build api` e, em `web/`, `npm install && npx ng build`
cd web && npm test      # regra de comparação do código (aba Erros)
```

O servidor lê a porta de `PORT` (padrão 3000). As lições do curso sobem a API em http://localhost:5080 (a 5000 é usada pelo AirPlay no macOS).
