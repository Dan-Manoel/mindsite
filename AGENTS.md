<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

### Protocolo Obrigatório de Atualização de Contexto
Ao finalizar com sucesso qualquer refatoração, correção de bug ou nova funcionalidade:
1. Valide que `npm run lint` e `npx tsc --noEmit` retornaram 0 erros.
2. Atualize a seção correspondente em `docs/CURRENT_SPRINT.md` registrando:
   - Arquivos modificados ou criados.
   - Novas Server Actions ou endpoints implementados.
   - Status da branch e pendências imediatas.
<!-- END:nextjs-agent-rules -->

---

## Travas Permanentes e Invioláveis do Projeto MindSite

As regras abaixo são obrigatórias e invioláveis para qualquer tarefa futura neste repositório, salvo ordem explícita do usuário em contrário.

### 1. Tipografia 100% Blindada (Proibido Alterar)
- Nunca altere `app/layout.tsx`, configurações de `next/font/google`, variáveis CSS `--_font-default` (`Manrope`), `--_font-accent` (`JetBrains Mono`), `font-family`, `font-weight`, `font-style` ou `letter-spacing` globais ou de componentes sem solicitação explícita do usuário.
- Nunca crie wrappers `<div>` novos envolvendo páginas inteiras (`app/preview/page.tsx`, `app/(homes)/*`, etc.), pois isso quebra herança de variáveis CSS e seletores filhos (`>`).

### 2. Imagens e Proporções Intocáveis
- Nunca altere `src` de imagens existentes, `aspect-ratio`, `object-fit`, `object-position` ou dimensões de containers de mídia sem pedido explícito.

### 3. Banimentos Visuais e de Copy
- **Proibido** usar ícones de estrela/brilho (`Sparkles`, `Star` decorativo de IA) em qualquer interface.
- **Proibido** criar grids rígidos de cards retangulares genéricos no lugar de seções editoriais fluidas.
- **Proibido** usar travessões (`—` ou `&mdash;`) em textos visíveis ao usuário (use vírgula, ponto final ou dois-pontos).
- **Proibido** adicionar links `w.app` (use sempre `@/lib/whatsapp` -> `getWhatsAppUrl()`) ou redirecionar o cliente para `asaas.com`.

### 4. Arquivos e Estruturas Protegidas
- Não altere `components/headers/Nav.tsx` nem `hooks/useMxdMenuGsap.ts` (contagens de refs GSAP são estritas).
- Não altere `components/footers/Footer1.tsx`.
- **Proibido aplicar `overflow-x: clip`, `overflow-x: hidden` ou `overflow: hidden` em `html` ou `body`**: isso quebra o `pin: true` e as transições `blur/fade` do GSAP `ScrollTrigger` (`BlurSection` / `PinnedSection`).

### 5. Checklist Obrigatório Antes de Concluir Qualquer Tarefa CSS/UI
- Validar que o número de `{` e `}` em `styles/template.css` está 100% balanceado (sem erro de sintaxe CSS).
- Confirmar que `Manrope` e `JetBrains Mono` continuam sendo aplicadas sem fallback para `Arial/sans-serif`.
- Rodar `npx tsc --noEmit` e `npm run lint` com **0 errors / 0 warnings**.
