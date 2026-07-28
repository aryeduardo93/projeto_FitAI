# AGENTS.md

## Stack

- Next.js 15 com App Router e TypeScript.
- Supabase para banco de dados, autenticação e storage.
- OpenAI API via Responses API. Use `gpt-5.6-luna` como padrão por ser eficiente e econômico; altere o modelo apenas quando os requisitos de qualidade justificarem.
- Tailwind CSS e Shadcn/ui.

## Arquitetura

- Use Server Components por padrão.
- Adicione `"use client"` somente quando a interface realmente precisar de estado, efeitos, APIs do navegador ou interatividade no cliente.
- Mantenha chamadas ao Supabase e à OpenAI no servidor sempre que possível.
- Nunca exponha chaves secretas ou credenciais de API no client-side.

## TypeScript e qualidade

- Use tipagem TypeScript explícita e segura em todo o código.
- Nunca use `any`. Prefira tipos concretos, generics, `unknown` com narrowing ou tipos gerados.
- Nunca deixe `console.log` no código final.
- Antes de concluir uma alteração, execute `npm run lint` e `npm run build`.

## Formulários

- Construa formulários com `react-hook-form`.
- Valide dados com schemas do `zod` no cliente e novamente no servidor.
- Use `@hookform/resolvers/zod` para integrar validação e formulário.

## Design

- Dark mode é o tema padrão.
- Use gradientes sutis em violet/indigo apenas nos destaques.
- Cards devem ter bordas discretas, bom contraste e hierarquia visual clara.
- Desenvolva mobile-first e valide a responsividade em telas maiores.
- Priorize os componentes do Shadcn/ui e mantenha consistência de espaçamento, estados de foco e acessibilidade.
