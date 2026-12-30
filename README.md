# pool-clean

App para exibir custo estimado de limpeza de piscina

Cada limpeza tem um ou mais ciclos; o total soma os produtos usados e a mão de obra. Funciona só no
navegador (sem login e sem servidor), pode ser instalado no celular e abre sem internet.

Além dos cinco produtos originais, dá para cadastrar outros em **Produtos**. As decisões tomadas na
construção estão em [`docs/decisions.md`](docs/decisions.md).

## Rodar

Requer Node 22.12 ou mais novo.

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # gera dist/
npm run preview    # serve dist/ com os mesmos cabeçalhos da produção
```

## Testar

```bash
npm run lint
npm run typecheck
npm test                             # unitários, com cobertura mínima de 95% no domínio
npx playwright install chromium      # só na primeira vez
npm run test:e2e                     # ponta a ponta em 1280 px e 375 px
```

`npm run format` formata o código. `npm run icons` regenera os ícones a partir de `public/icon.svg`.

## Publicar na Vercel

1. Na Vercel, importe este repositório.
2. Confirme o preset **Vite**. O `vercel.json` já define o resto e não há variáveis de ambiente.

## Limitações dos dados

Tudo fica no `localStorage` do navegador.

- Os dados não passam de um aparelho ou navegador para outro.
- Limpar os dados do navegador apaga tudo.
- O armazenamento é separado **por endereço**. O link de preview da Vercel e o endereço de produção
  têm dados diferentes, e trocar de domínio faz os dados "sumirem". Use sempre o endereço de
  produção e exporte antes de trocar.
- O Safari pode apagar dados de sites sem uso por alguns dias. Instalar na tela inicial e fazer
  backup reduz o risco.

O backup abre pelo botão **Backup dos dados**, no alto da tela **Produtos**. O importador também
aceita o arquivo `dados-piscina.json` da versão de computador.

## Estrutura

```
src/domain          funções puras: cálculo, sugestões, preços da época, resumo
src/application     store, portas, salvamento automático, desfazer
src/infrastructure  localStorage, backup, formato antigo, área de transferência
src/features        telas: histórico, limpeza, produtos
src/shared          componentes, formatação, estilos
src/app             composição: rotas, layout, erros, atualização do PWA
```

As regras de dependência entre essas pastas são verificadas pelo ESLint.
