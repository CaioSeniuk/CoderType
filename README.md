# CoderType

Treine digitação de código montando um projeto de verdade, etapa por etapa. Front em Angular (`web/`), backend em Node + TypeScript (`server/`), sem banco de dados e sem limite de tempo.

## Rodar

```
docker compose up --build
```

Abra http://localhost:3000. Para reconstruir sozinho ao editar o código: `docker compose watch`.

## Como funciona

Tela inicial → escolha o projeto → na lateral, cada stack tem uma lista de etapas (hoje 10, e o .NET tem 11). Cada etapa mostra o código para digitar (o texto cinza é o que falta escrever) e, no painel de baixo, abas **Etapa** (explicação e o que o projeto terá ao final), **Sintaxe** (cada item explicado) e **Erros** (só aparece quando há erros). Você digita livremente, colar é bloqueado e o progresso (✓, guardado pelo título da etapa) fica no `localStorage`. **Próxima etapa** só avança se o código digitado em todos os arquivos da etapa estiver correto; senão a aba Erros mostra o que corrigir (a árvore e as setas ← → navegam sem essa regra).

Na barra da direita, a seção **Projeto** mostra as pastas do projeto como numa IDE: arquivos já feitos em cinza, os da etapa aberta em amarelo e os que ainda virão em itálico. Clicar num arquivo abre a etapa em que ele é digitado (a mais recente até a etapa atual; se ainda não chegou lá, a primeira em que aparece). O .NET segue Repository + Service: `Models/` (dados), `Data/` (EF), `Repositories/` (acesso ao banco), `Services/` (regras) e `Endpoints/` (rotas).

Atalhos: **Ctrl + `** mostra/esconde o painel de baixo; **Shift + Esc** liga/desliga o modo foco (só o código); **Tab** insere 4 espaços; **Esc** tira o foco do campo de digitação. O que você digitou em cada arquivo também é salvo ali como rascunho (volta ao recarregar ou ao trocar de arquivo/etapa); "Repetir arquivo" apaga o rascunho e, ao concluir a etapa, os rascunhos dela somem e fica só o ✓. O rascunho vale por navegador (e por endereço: `localhost` e `127.0.0.1` guardam separado): limpar os dados do site apaga tudo. Ao reabrir, o cartão do projeto mostra "Continuar de: …" e leva à etapa onde você parou; na árvore, ✎ marca etapas com rascunho e ✓ as concluídas.

Projeto atual: **Loja Tecla** (.NET + Entity Framework + TypeScript + Angular). Faça a etapa N de todas as stacks antes da N+1. Precisa de .NET SDK 10 e Angular CLI 22.

## Editar ou criar lições

Cada projeto é uma pasta em `server/projects/` (hoje `loja/`) e o código das lições é feito de **arquivos reais**, com o caminho real do projeto. O back-end lê tudo ao iniciar e entrega em `/api/projects`; o front-end não muda.

```
server/projects/loja/
  projeto.json                      id, name, description, resumo
  01-dotnet/
    stack.json                      id, area, name
    01-variaveis-e-tipos/
      etapa.json                    title, why, explain, checkpoint, syntax, files (e run, opcional)
      files/api/Services/Etiqueta.cs   o código que o aluno digita
```

- A ordem de stacks e etapas vem do **prefixo numérico** das pastas (`01-`, `02-`...). O número de etapas por stack é livre (mínimo 1).
- `files` em `etapa.json` lista os caminhos, na ordem em que aparecem para o aluno. Cada um precisa existir em `files/`, e nada em `files/` pode ficar fora da lista.
- O caminho (ex.: `api/Services/ProdutoService.cs`) define a árvore da barra da direita: escreva o mesmo caminho nas etapas que refazem o arquivo. Texto que não é caminho (como `terminal.sh`, só comandos) não entra na árvore.
- Cada etapa precisa de `title`, `why`, `explain`, `checkpoint` e ao menos 3 itens de `syntax`. Títulos não podem se repetir dentro da stack (o ✓ e o rascunho usam o título).
- Lição mal formada impede o servidor de iniciar e o erro diz a pasta, a stack e a etapa. Depois de editar: `docker compose up --build -d` (ou `docker compose watch`).

## Testes

```
cd server && npm test            # carregador das lições e servidor
cd server && npm run test:dotnet # compila o C# das lições a cada etapa (precisa do .NET SDK; ~15 s)
cd web && npm test      # regra de comparação do código (aba Erros)
```

O servidor lê a porta de `PORT` (padrão 3000). As lições do curso sobem a API em http://localhost:5080 (a 5000 é usada pelo AirPlay no macOS).
