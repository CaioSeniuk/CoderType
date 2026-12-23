# Para a IA que vai adaptar este template

Este zip é um desafio do CoderType. Troque o conteúdo (textos, trilhas, etapas e código), mas **mantenha
exatamente esta estrutura**. Não invente pastas nem renomeie níveis. Devolva um zip com o `desafio.yml` na raiz.

```
desafio.yml                         id, name, resumo, description
base/                               opcional: arquivos do projeto que o aluno não digita
  <caminho real>.txt
<nome-do-desafio>/                  nome do projeto: minúsculas, sem acento, hífens ("Docker do Zero" -> docker-do-zero)
  01-<trilha>/
    trilha.yml                      id, name, area
    01-<etapa>/
      etapa.yml                     title, why, explain, checkpoint, syntax, files e, opcional, run
      files/<caminho real>.txt
```

O importador recusa o zip se qualquer regra abaixo for quebrada:

1. Não crie as pastas `trilhas/` nem `etapas/`. A trilha fica direto dentro de `<nome-do-desafio>/`, com prefixo
   numérico (`01-docker`), e as etapas ficam direto dentro da trilha (`01-conhecendo-o-docker`).
2. O `trilha.yml` fica dentro da pasta da trilha, nunca acima da pasta do desafio.
3. Todo arquivo de código em `files/` e em `base/` termina em `.txt` (`compose.yaml.txt`). Na lista `files` do
   `etapa.yml` o caminho vai sem o `.txt` (`compose.yaml`).
4. Cada caminho listado em `files` existe em `files/`, e nada em `files/` fica fora da lista.
5. Use caminhos com pasta (`scripts/01-info.sh`) para o arquivo aparecer na árvore do projeto. Nome sem `/` não aparece.
6. Cada etapa tem `title`, `why`, `explain`, `checkpoint` e ao menos 3 itens em `syntax` (`term` e `text`), tudo como
   texto. Valores como `true`, `null` ou `10` ficam entre aspas. Qualquer texto (name, resumo, description, area, title,
   why, explain, checkpoint, run, term, text) pode ser bilíngue: `title: { en: First step, pt-BR: Primeira etapa }`;
   basta um dos dois idiomas, e o app mostra o outro quando faltar a tradução.
7. Título de etapa não se repete dentro da trilha, e o `id` de trilha não se repete dentro do desafio.
8. Arquivos extras (API, site, README) vão em `base/`, com `.txt` no fim, não em `extras/`.
9. Nenhum caminho com `..`, começando com `/` ou com `\`.
10. No máximo 500 arquivos e 10 MB no total, já descompactado.

Nos arquivos de `files/`, o importador não recusa, mas ajusta o que o aluno não consegue digitar: remove o BOM e os
espaços no fim das linhas, junta letra e acento gravados separados e troca tab por 4 espaços (só `Makefile` e `*.mk` mantêm o tab).

Antes de entregar, mostre a árvore de arquivos (uma lista de caminhos) e confira cada regra. Este arquivo
(`LEIA-ME-IA.md`) pode ficar no zip: o importador o ignora.
