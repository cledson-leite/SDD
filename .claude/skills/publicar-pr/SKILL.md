---
name: publicar-pr
description: Publica o grupo de tickets de uma pilha de branches — commita o que sobrou, faz o push da branch do topo e abre UMA PR com todas as issues da pilha (Closes #n), autoatribuída ao usuário e com o diagrama da pilha no corpo. Roda à mão, depois do /gate-qualidade e do /roteiro-teste-local (se houver UI). Uso — /publicar-pr [base].
argument-hint: [base]
model: claude-sonnet-5-5
effort: low
disable-model-invocation: true
---

Argumento: `$ARGUMENTS` = base da PR. Sem ele: `develop`. O `/aprovar-pr` só mergeia PR com base `develop`, então outra base só com ordem do usuário. Invocar esta skill é a ordem do usuário para **um** push e **uma** PR; nada além disso.

## 1. Pré-checagens (qualquer falha = pare e relate)

1. Branch atual é a do **topo** da pilha e não é `develop`/`homolog`/`main`.
2. `.claude/state/<branch com / trocado por ->/ledger.md` existe (o gate rodou nesta branch). Não existe → avise e pergunte se segue mesmo assim.
3. O diff (`git diff <base>...HEAD --name-only`) tem `*.tsx`/`*.css`? Então pergunte (`AskUserQuestion`, junto da pergunta do passo 2 se houver) se o teste local (`/roteiro-teste-local`) foi feito. Não foi → pare.
4. `gh pr list --head <branch> --state open`: já existe PR → pare e informe o nº (esta skill não atualiza PR existente).

## 2. Commitar o que sobrou

`git status --porcelain`. Alteração em arquivo **rastreado** → mostre o `git diff --stat` e pergunte se commita; confirmado, Conventional Commits, só os arquivos mostrados (`git add <arquivo>`, nunca `-A`), citando a issue no corpo (`Refs #<n>`). Sem confirmação, pare. Untracked pode ficar.

## 3. Juntar as issues e o diagrama

`node .claude/scripts/diagrama-pilha.mjs <base>` devolve o diagrama Mermaid da pilha (cada branch com as issues `#n` citadas nos seus commits) e a linha `Issues da pilha`.

- Issue sem `#n` em nenhum commit de um elo (aparece "sem issue citada"): pergunte o nº ao usuário. Nunca deduza pelo título da branch.
- Confira cada issue com `gh issue view <n> --json state,title`; fechada ou inexistente → pare e relate.
- Uma PR só, para a pilha inteira. Branches intermediárias ficam só locais (sem push, sem PR).

## 4. Push

Mostre em uma linha: branch, base, nº de commits e as issues. Então `git push -u origin <branch>`. O hook `pedir-push.mjs` pede a confirmação do usuário neste comando; sem "sim", pare. Rejeitado por divergência → pare e relate; **nunca** `--force` aqui.

## 5. Abrir a PR

Escreva o corpo num arquivo temporário (`mktemp`) e use `--body-file`:

```markdown
## Resumo
<2 a 4 linhas: o que o grupo entrega, vindas das issues>

## Issues
Closes #<a>
Closes #<b>

## Pilha de branches
<o bloco mermaid do script>

## Como foi validado
- `/gate-qualidade`: <nota do audit e rodadas, se constar no ledger>
- Teste local: <feito / não aplicável (sem UI)>
```

```bash
gh pr create --base <base> --head <branch> --assignee "@me" --title "<título Conventional Commits>" --body-file <md>
```

Título: o tipo e o escopo do commit mais representativo (`feat(<módulo>): ...`), até 70 caracteres; várias issues → o tema comum, não a lista. Sem `--draft`, sem `--reviewer`, sem labels (o triage já rotulou as issues).

## 6. Fechamento

Confirme `gh pr view --json number,url,assignees,closingIssuesReferences` e reporte: URL, base, assignee, issues que a PR fecha. Próximo passo: `/auditar-pr <nº>`. **Nunca** merge, fechamento de issue, push de outra branch ou `git push --force`.
