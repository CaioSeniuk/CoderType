# CoderType

Treine digitação de código montando um projeto de verdade, etapa por etapa. Front em Angular (`web/`), backend em Node + TypeScript (`server/`), sem banco de dados e sem limite de tempo.

## Rodar

```
docker compose up --build
```

Abra http://localhost:3000. Para reconstruir sozinho ao editar o código: `docker compose watch`.

## Como funciona

Tela inicial → escolha o projeto → na lateral, cada stack tem 10 etapas. Cada etapa mostra o código para digitar (o texto cinza é o que falta escrever) e, no painel de baixo, abas **Etapa** (explicação e o que o projeto terá ao final), **Sintaxe** (cada item explicado) e **Erros** (só aparece quando há erros). Você digita livremente, colar é bloqueado e o progresso (✓, guardado pelo título da etapa) fica no `localStorage`. **Próxima etapa** só avança se o código digitado em todos os arquivos da etapa estiver correto; senão a aba Erros mostra o que corrigir (a árvore e as setas ← → navegam sem essa regra).

Atalhos: **Ctrl + `** mostra/esconde o painel de baixo; **Shift + Esc** liga/desliga o modo foco (só o código); **Tab** insere 4 espaços; **Esc** tira o foco do campo de digitação. O que você digitou em cada arquivo também é salvo ali como rascunho (volta ao recarregar ou ao trocar de arquivo/etapa); "Repetir arquivo" apaga o rascunho e, ao concluir a etapa, os rascunhos dela somem e fica só o ✓. O rascunho vale por navegador (e por endereço: `localhost` e `127.0.0.1` guardam separado): limpar os dados do site apaga tudo. Ao reabrir, o cartão do projeto mostra "Continuar de: …" e leva à etapa onde você parou; na árvore, ✎ marca etapas com rascunho e ✓ as concluídas.

Projeto atual: **Loja Tecla** (.NET + Entity Framework + TypeScript + Angular). Faça a etapa N de todas as stacks antes da N+1. Precisa de .NET SDK 10 e Angular CLI 22.

## Editar ou criar lições

O conteúdo fica em arquivos JSON em `server/projects/` (um por projeto, hoje `loja.json`); o back-end lê a pasta ao iniciar e entrega tudo em `/api/projects`. Para um projeto novo, crie outro `.json` ali: ele aparece na tela inicial.

Estrutura: `stacks` (cada uma com `id`, `area`, `name`) → `steps` → `title`, `why`, `explain`, `checkpoint`, `syntax` e `files` (opcional: `run`, comandos de terminal da etapa). Em cada arquivo, `code` é uma **lista de linhas**. Cada stack precisa de 10 etapas, e cada etapa de `why`, `checkpoint`, `files` e ao menos 3 itens de `syntax`; senão o servidor não inicia e diz qual arquivo e stack estão errados. Títulos de etapa não podem se repetir dentro da stack (o ✓ e o rascunho usam o título). Depois de editar, `docker compose up --build -d` (ou `docker compose watch`).

## Testes

```
cd server && npm test   # carregador das lições e servidor
cd web && npm test      # regra de comparação do código (aba Erros)
```

O servidor lê a porta de `PORT` (padrão 3000). As lições do curso sobem a API em http://localhost:5080 (a 5000 é usada pelo AirPlay no macOS).
