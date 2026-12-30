# Decisões tomadas na construção

## Ferramentas

- **TypeScript 6.0**, não 7: o `typescript-eslint` ainda não aceita a versão 7.
- **Sem `eslint-plugin-jsx-a11y`**: não aceita o ESLint 10. A acessibilidade é verificada com axe
  nos testes ponta a ponta.
- **`zod/mini`** com `jitless`: pacote menor e sem `new Function`, que a CSP bloqueia.
- `npm audit` aponta avisos moderados em dependências do `workbox-build`. Elas só rodam no build e
  não vão para o navegador.

## Regras

- **"Algo preenchido"** para encerrar é uma quantidade ou mão de obra não vazia. Escolher só o
  produto de pH ou mudar um nome não conta.
- **Preços em limpeza encerrada:** além de copiar os preços ao sair da tela (7.4), o app copia
  antes de qualquer mudança no cadastro. Cobre o caso de a aba ser fechada com a tela aberta.
- **Desfazer** restaura só o que a ação mexeu, para não perder edições feitas depois. Na importação,
  restaura todos os dados.
- **Excluir um rascunho** (limpeza nova sem edição) não oferece "Desfazer": não havia nada salvo.
- **Sugestão de outra unidade:** clicar mantém a unidade original. Se a família não combinar com a
  embalagem, o erro aparece em vez de o valor ser reinterpretado.
- **Unidade sugerida** vale só com o campo vazio e é gravada quando a pessoa digita.
- **pH com quantidade e sem produto** (só possível em dados importados) mostra os controles para o
  erro ficar visível.
- **Backup antigo** precisa ter ao menos `cfg`, `jobs` ou `cycles`.

## Textos que a especificação não define

- "Importar 1 limpeza?" no singular.
- "O navegador bloqueou o armazenamento. O app funciona, mas nada será salvo."
- "Não consegui ler os dados salvos neste navegador. Guardei uma cópia e abri o app vazio."
  com o botão "Baixar cópia".
- "Os dados foram salvos por uma versão mais nova do app. Recarregue a página."
- A lista de limitações na tela de backup resume a seção 8.5.

## Produtos criados pela pessoa

Pedido posterior à especificação (muda as seções 1.6 e 4).

- Aparecem em todo ciclo, depois do clarificante, e entram em totais, resumo e sugestões.
- Aceitam as quatro unidades. A unidade inicial é kg.
- Excluir um produto já lançado o arquiva: some do cadastro e dos ciclos novos, e o histórico não
  muda. Nunca lançado, é apagado. Os dois têm "Desfazer".
- Os cinco produtos originais não podem ser excluídos.
- O formato salvo passou para `schemaVersion` 2, com migração da versão 1.

## Interface

- **Backup em modal** (pedido posterior à especificação, muda a seção 9): abre pelo botão "Backup dos
  dados" no alto de Produtos. O erro de arquivo inválido aparece dentro do modal, porque o aviso
  flutuante ficaria escondido atrás dele.
- Trocar de aba de ciclo substitui o endereço no histórico do navegador, para "voltar" sair da
  limpeza de uma vez.
- "Por produto" e "Por ciclo" ficam ambos montados, para os blocos abertos continuarem abertos.
- Com atualização disponível em várias abas, cada uma só recarrega quando a pessoa clica em
  "Atualizar".
