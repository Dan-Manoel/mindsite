# Documentação Técnica do Projeto Mindset (MindSite)

> **Documento de Auditoria Arquitetural Forense (100% Baseado no Código-Fonte Real)**  
> **Repositório:** `site-mindsite` (`Mindsite@1.0.0`)  
> **Escopo:** Vitrine Institucional, Motor de Animações (GSAP/Lenis/Swiper/Matter.js), Catálogo de Templates/Sandbox (`/preview/[slug]`), Portal do Cliente (`/portal/*`), Painel Executivo Administrativo (`/admin/*`), Motor Financeiro (InfinitePay + Crons), Mensageria Transacional (Resend) e Banco de Dados/Storage (Prisma + Supabase).

---

## 1. Visão Geral & Stack Tecnológica

### 1.1. Dependências e Versões Exatas (`package.json`)

Extraído literalmente de `package.json`:

| Categoria | Pacote | Versão no `package.json` | Papel na Arquitetura |
| :--- | :--- | :--- | :--- |
| **Core Framework** | `next` | `^16.4.3` | Framework Full-Stack React com App Router, Server Components, Server Actions e Route Handlers. |
| **UI Runtime** | `react` / `react-dom` | `19.2.4` | Biblioteca base de UI (React 19, hooks concorrentes como `useActionState`, `useTransition`, `use`). |
| **Linguagem & Tipagem** | `typescript` | `^5` | Tipagem estática estrita (`strict: true`). |
| **ORM & Database** | `@prisma/client` / `prisma` | `6.4.1` | ORM relacional conectado ao PostgreSQL do Supabase (Supavisor Transaction Pooler `:6543` + Direct `:5432`). |
| **BaaS, Auth & Storage** | `@supabase/supabase-js` | `^2.118.0` | Cliente oficial Supabase para Auth, Admin (`service_role`) e Storage (`ticket-attachments`, `expense-receipts`, `avatars`). |
| **SSR Auth Cookies** | `@supabase/ssr` | `^0.12.7` | Gerenciamento de sessão JWT em cookies HTTP no `middleware.ts`, Server Components e Server Actions. |
| **Animações & Timeline** | `gsap` | `^3.14.2` | Motor principal de animações (`ScrollTrigger`, `CustomEase`, `SplitText`, `Flip`). |
| **Smooth Scroll** | `lenis` | `^1.3.21` | Rolagem inercial suave sincronizada ao `gsap.ticker` e `ScrollTrigger.scrollerProxy`. |
| ** Física 2D / Canvas** | `matter-js` / `@types/matter-js` | `^0.20.0` / `^0.20.2` | Simulação de física 2D e gravidade em seções interativas (`CommonGravitySection.tsx`). |
| **Sliders & Carrosséis** | `swiper` | `^12.1.3` | Carrosséis touch/parallax (`InnerPagesSlider.tsx`, `TestimonialsSwiperBlock.tsx`). |
| **Parallax & Efeitos de Texto** | `ukiyojs` / `split-type` / `typed.js` | `^4.2.0` / `^0.3.4` / `^3.0.0` | Parallax de imagens (`UkiyoParallax.tsx`), divisão tipográfica e efeito máquina de escrever (`CommonHeroTyped.tsx`). |
| **Utilitários de Mídia** | `imagesloaded` / `sharp` | `^5.0.0` / `^0.35.5` | Detecção de carregamento de imagens no DOM e otimização de imagens server-side do Next.js. |
| **Estilização & Grid** | `bootstrap` | `^5.3.8` | Grid system (`container-fluid`, `row`, `col-*`) compilado em `public/css/plugins.css` e `public/css/main.css`. **Nota:** Não há Tailwind CSS instalado em `package.json`; classes utilitárias pontuais coexistem com `styles/template.css` e estilos inline. |
| **Ícones** | `@phosphor-icons/web` / `lucide-react` | `^2.1.2` / `^1.61.0` | Fontes de ícones Phosphor (`ph`, `ph-thin`, `ph-bold`, `ph-fill`) em `public/fonts/Phosphor/` e ícones Lucide React. |
| **E-mail Transacional** | `resend` | `^6.32.0` | SDK oficial do Resend para disparo de e-mails transacionais HTML (`lib/resend.ts`). |
| **Validação de Dados** | `zod` | `^4.6.7` | Validação de schemas de formulários e Server Actions (`contact.schema.ts`, `tickets.schema.ts`). |
| **Web Analytics** | `@vercel/analytics` | `^2.0.1` | Coleta de métricas de tráfego real (`<Analytics />` no `app/layout.tsx`). |
| **Qualidade & Linting** | `eslint` / `eslint-config-next` / `prettier` | `^9` / `16.2.3` / `^3.5.3` | Linter Flat Config (`eslint.config.mjs`) e formatação de código. |

---

### 1.2. Scripts Disponíveis (`package.json`)

- `npm run dev` $\rightarrow$ `next dev` (inicia servidor de desenvolvimento).
- `npm run build` $\rightarrow$ `prisma generate && next build` (gera Prisma Client e compila produção).
- `npm run start` $\rightarrow$ `next start` (inicia servidor de produção).
- `npm run check` $\rightarrow$ `tsc --noEmit && next lint` (checagem combinada).
- `npm run lint` $\rightarrow$ `eslint` (executa ESLint 9 com Flat Config).
- `npm run format` $\rightarrow$ `prettier --write .`
- `npm run format:check` $\rightarrow$ `prettier --check .`
- `npm run postinstall` $\rightarrow$ `prisma generate` (hook automático pós-instalação).

---

### 1.3. Configurações Críticas (`next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vercel.json`)

1. **`next.config.ts`**:
   - Define `allowedDevOrigins: ['192.168.2.5']` e exporta `module.exports = { allowedDevOrigins: ['192.168.2.12'] }`.
   - **Atenção:** Como o arquivo mistura `export default nextConfig` com `module.exports = ...`, o CommonJS `module.exports` prevalece em runtime Node.
2. **`tsconfig.json`**:
   - `target: "ES2017"`, `strict: true`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`.
   - Path alias duplo: `"@/*": ["./*", "./src/*"]`. Isso permite que `@/lib/...` ou `@/components/...` resolvam tanto na raiz (`./lib`, `./components`) quanto no diretório espelhado `./src/`.
3. **`eslint.config.mjs`**:
   - Usa `eslint-config-next/core-web-vitals` e `eslint-config-next/typescript`.
   - Regras customizadas: `@typescript-eslint/no-explicit-any: "warn"`, `@typescript-eslint/no-unused-vars: ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }]`, e `@next/next/no-img-element: "off"`.
4. **`vercel.json`**:
   - Configura 2 Cron Jobs oficiais na Vercel:
     - `/api/cron/invoices-lifecycle` $\rightarrow$ `"0 11 * * *"` (diariamente às 11:00 UTC / 08:00 BRT).
     - `/api/cron/tickets-autoclose` $\rightarrow$ `"0 * * * *"` (a cada hora no minuto 0).

---

## 2. Árvore de Diretórios & Mapa Completo de Rotas

### 2.1. Estrutura Resumida de Pastas

```text
site-mindsite/
├── app/                          # Rotas do Next.js App Router
│   ├── (blogs)/                  # Grupo de rotas de Blog e Artigos (usa Footer2 no layout)
│   ├── (homes)/                  # 10 Landings de demonstração do catálogo interno
│   ├── (other-pages)/            # Páginas institucionais (about-me, about-us, contact, faq, pricing, services, team, 404)
│   ├── (projects)/               # Páginas de portfólio/cases (works-default, works-grid, works-grid-sticky, project-details)
│   ├── actions/                  # Server Actions ("use server") de Auth, Portal, Admin, Finanças, Tickets, Despesas e Contato
│   ├── admin/                    # Painel Executivo do Dono (dashboard, clients, new, [id]/edit, chamados)
│   ├── api/                      # Route Handlers (contact, webhooks/infinitepay, cron/*, dev/mail-preview)
│   ├── login/                    # Tela de Login unificada (Cliente e Admin)
│   ├── portal/                   # Área Logada do Cliente (dashboard, perfil, chamados)
│   ├── preview/                  # Vitrine principal (page.tsx) e Sandbox Iframe ([slug]/page.tsx)
│   ├── layout.tsx                # RootLayout global (Fontes, Header1, MenuRuntimeShell, TemplateRuntimeProvider, Analytics)
│   ├── middleware.ts             # Cópia legada de middleware dentro de app/ (NÃO executada pelo Next.js)
│   ├── not-found.tsx             # Handler global de erro 404
│   └── page.tsx                  # Rota raiz "/" (renderiza <PreviewPage /> de app/preview/page.tsx)
├── components/                   # Componentes React da Vitrine, Animações, Headers, Footers e Admin
│   ├── admin/                    # IssueInvoiceModal.tsx, RealizedRevenueChart.tsx
│   ├── animations/               # 23 componentes GSAP/Lenis/Matter.js/Ukiyo/SplitText
│   ├── blogs/                    # Componentes das páginas de blog e artigos
│   ├── common/                   # TemplateRuntimeProvider, LenisContext, SmoothAnchorLink, BackToTop, testimonials
│   ├── cursor/                   # CustomCursor, CursorContext, CursorTarget, cursorTypes
│   ├── footers/                  # Footer1 (vitrine/planetas), Footer2 (institucional), Footer3, Footer4, FooterBackToTop
│   ├── headers/                  # Header1, MenuRuntimeShell, Nav, NavTrigger, ThemeSwitcher
│   ├── homes/                    # Seções específicas das 10 landings em app/(homes)/
│   ├── media/                    # AutoplayLoopVideo.tsx
│   ├── other-pages/              # Seções de 404, about-me, about-us, contact, faq, pricing, services, team
│   ├── preview/                  # Os 8 blocos que compõem a Home Page atual (Hero, DemoGrid, ResponsivePromo, etc.)
│   └── projects/                 # Seções de works-default, works-grid, works-grid-sticky, project-details
├── data/                         # Fontes de dados estáticas (.ts)
│   ├── templates.ts              # Catálogo dos 19 templates para o Sandbox /preview/[slug]
│   ├── menu.ts                   # Links do menu fullscreen (homeLinks, worksLinks, pageLinks, insightLinks)
│   ├── footer.ts                 # Colunas de links e camadas de nuvens do Footer1
│   ├── projects.ts               # Dados de projetos das páginas de portfólio
│   ├── services.ts               # Dados de serviços
│   ├── facts.ts                  # Dados estatísticos/contadores
│   ├── testimonials.ts           # Depoimentos
│   └── digitalDesignerProjectsShowcase.ts
├── hooks/                        # 7 Custom Hooks de animação e layout (useMxdMenuGsap, useHeaderScrollHidden, etc.)
├── lib/                          # Camada de infraestrutura, integrações, banco e utilitários
│   ├── integrations/             # autentique.ts (GraphQL API v2 do Autentique)
│   ├── mail/                     # 9 templates HTML responsivos de e-mail transacional
│   ├── payment/                  # infinitepay.ts (Checkout Link + payment_check)
│   ├── supabase/                 # client.ts, server.ts, admin.ts
│   ├── template/                 # Motores imperativos GSAP/DOM (mxdMenuGsap, cursorHitTest, ctaMarqueeEffects, stackCardsEffects, etc.)
│   ├── audit.ts                  # Helper de gravação na tabela audit_logs
│   ├── prisma.ts                 # Singleton global do PrismaClient
│   ├── resend.ts                 # Singleton do Resend + wrapper seguro sendTransactionalEmail()
│   ├── utils.ts                  # Timezone America/Sao_Paulo, Regra D+1, parseLocalDate, getAppBaseUrl
│   └── validators.ts             # Validação e máscara de CPF/CNPJ (isValidDocument, maskDocument)
├── prisma/
│   └── schema.prisma             # Schema completo do banco PostgreSQL (9 models, 10 enums)
├── public/                       # Assets estáticos (css/, fonts/, img/, video/)
├── src/                          # Diretório espelho parcial (contém cópias de lib/, components/admin/ e _actions/)
├── styles/                       # template.css (importa public/css/*.css) e menu-open.css
├── tools/                        # Scripts utilitários Node (.mjs) de manutenção de seções Blur
└── types/                        # Declarações TypeScript (.d.ts e interfaces de domínio)
```

---

### 2.2. Tabela Completa de Rotas da Aplicação

#### A) Rotas Públicas Principais & Vitrine
| Rota (URL) | Arquivo Fonte | Propósito |
| :--- | :--- | :--- |
| `/` | `app/page.tsx` | **Home Page oficial**. Reexporta `metadata` de `app/(homes)/index-branding-studio/page.tsx` e renderiza `<PreviewPage />` (`app/preview/page.tsx`). |
| `/preview` | `app/preview/page.tsx` | Vitrine principal com Hero, Catálogo de Templates (`DemoGrid`), Mobile Promo, Stacks, Slider de Páginas Internas, Engenharia Modular, Qualidade Técnica, CTA e `Footer1`. |
| `/preview/[slug]` | `app/preview/[slug]/page.tsx` | **Rota Dinâmica (Sandbox de Template)**. Busca o `slug` em `data/templates.ts`, oculta o Header/Menu/Cursor globais via CSS e exibe uma TopBar preta (`64px`) com botão `"Voltar à Vitrine"`, categoria/título, botão `"Contratar este Template"` (`/contact?service=template&ref=${slug}`) e um `<iframe>` apontando para `template.hostedUrl`. |
| `/login` | `app/login/page.tsx` | Tela de autenticação para Clientes e Administradores via Server Action `signInWithEmail` (`app/actions/auth.ts`). |

#### B) Rotas Públicas Institucionais (`app/(other-pages)/*` — Layout com `Footer2`)
| Rota (URL) | Arquivo Fonte | Propósito |
| :--- | :--- | :--- |
| `/about-me` | `app/(other-pages)/about-me/page.tsx` | Página "Sobre o Idealizador / Sobre Mim" (perfil, currículo, estatísticas e depoimentos). |
| `/about-us` | `app/(other-pages)/about-us/page.tsx` | Página "Sobre Nós / Sobre o Time" (manifesto, abordagem, processo, prêmios e parceiros). |
| `/services` | `app/(other-pages)/services/page.tsx` | Catálogo de serviços de engenharia digital, pilha de serviços (`ServicesDescriptionStack`) e prévia de blog. |
| `/pricing` | `app/(other-pages)/pricing/page.tsx` | Página de Preços: Custo de Setup (`SetupPricing`: Templates R$ 1.000, Personalizado R$ 5.000, SaaS e Portais R$ 9.000) + Planos de Sustentação (`PricingCards`: Essencial R$ 100/mês, Desenvolvimento R$ 300/mês, Avançado R$ 700/mês). |
| `/contact` | `app/(other-pages)/contact/page.tsx` | Página de Contato com formulário integrado ao Resend (`ContactForm.tsx` $\rightarrow$ `sendContactLead`), proteção Honeypot (`_gotcha`) e links sociais. |
| `/faq` | `app/(other-pages)/faq/page.tsx` | Perguntas Frequentes (accordion interativo), divisor parallax e CTA. |
| `/team` | `app/(other-pages)/team/page.tsx` | Página Nossa Equipe (`TeamList`, `SplitAboutTeam`, `TestimonialsSlider`). |
| `/404` | `app/(other-pages)/404/page.tsx` | Rota explícita de demonstração da tela de Erro 404 (`NotFound.tsx` + `Footer2.tsx`). |

#### C) Rotas Públicas de Demonstração Internas (`app/(homes)/*`, `app/(projects)/*`, `app/(blogs)/*`)
| Grupo | Rota (URL) | Arquivo Fonte | Propósito |
| :--- | :--- | :--- | :--- |
| **Homes (Demos Internas)** | `/index-branding-studio` | `app/(homes)/index-branding-studio/page.tsx` | Demo interna do template "Agência Criativa" (`branding-studio`). |
| **Homes (Demos Internas)** | `/index-creative-agency` | `app/(homes)/index-creative-agency/page.tsx` | Demo interna do template "Portfólio de Impacto" (`creative-agency`). |
| **Homes (Demos Internas)** | `/index-design-studio` | `app/(homes)/index-design-studio/page.tsx` | Demo interna do template "Estúdio de Design" (`design-studio`). |
| **Homes (Demos Internas)** | `/index-digital-agency` | `app/(homes)/index-digital-agency/page.tsx` | Demo interna do template "Agência Digital" (`digital-agency`). |
| **Homes (Demos Internas)** | `/index-digital-designer` | `app/(homes)/index-digital-designer/page.tsx` | Demo interna do template "Designer Digital" (`digital-designer`). |
| **Homes (Demos Internas)** | `/index-freelancer-portfolio` | `app/(homes)/index-freelancer-portfolio/page.tsx` | Demo interna do template "Portfólio Freelancer" (`freelancer-portfolio`). |
| **Homes (Demos Internas)** | `/index-personal-portfolio` | `app/(homes)/index-personal-portfolio/page.tsx` | Demo interna do template "Portfólio Pessoal" (`personal-portfolio`). |
| **Homes (Demos Internas)** | `/index-software-development-company` | `app/(homes)/index-software-development-company/page.tsx` | Demo interna do template "Empresa Inovadora" (`software-company`). |
| **Homes (Demos Internas)** | `/index-web-developer` | `app/(homes)/index-web-developer/page.tsx` | Demo interna do template "Portfólio Completo" (`web-developer`). |
| **Homes (Demos Internas)** | `/index-web-studio` | `app/(homes)/index-web-studio/page.tsx` | Demo interna do template "Estúdio Web" (`web-studio`). |
| **Projects (Portfólio)** | `/works-default` | `app/(projects)/works-default/page.tsx` | Vitrine de projetos em pilha (`ProjectsStack`) e lista. |
| **Projects (Portfólio)** | `/works-grid` | `app/(projects)/works-grid/page.tsx` | Vitrine de projetos em grade 3 colunas (`ProjectsGridX3Showcase`). |
| **Projects (Portfólio)** | `/works-grid-sticky` | `app/(projects)/works-grid-sticky/page.tsx` | Vitrine de projetos com coluna fixa (`ProjectsGridStickyShowcase`). |
| **Projects (Portfólio)** | `/project-details` | `app/(projects)/project-details/page.tsx` | Estudo de caso detalhado de um projeto. |
| **Blogs & Artigos** | `/blog-standard` | `app/(blogs)/blog-standard/page.tsx` | Listagem de blog padrão com barra lateral. |
| **Blogs & Artigos** | `/blog-creative` | `app/(blogs)/blog-creative/page.tsx` | Listagem de blog criativa em grid. |
| **Blogs & Artigos** | `/blog-article` | `app/(blogs)/blog-article/page.tsx` | Template de artigo único de blog. |
| **Blogs & Artigos** | `/inovacoes-frontend` | `app/(blogs)/inovacoes-frontend/page.tsx` | Artigo: Inovações em Front-end. |
| **Blogs & Artigos** | `/mundos-3d` | `app/(blogs)/mundos-3d/page.tsx` | Artigo: Criação de Mundos 3D. |
| **Blogs & Artigos** | `/elevando-workshops` | `app/(blogs)/elevando-workshops/page.tsx` | Artigo: Elevando Workshops Digitais. |
| **Blogs & Artigos** | `/design-em-motion` | `app/(blogs)/design-em-motion/page.tsx` | Artigo: Design em Motion. |
| **Blogs & Artigos** | `/web-design-minimalista` | `app/(blogs)/web-design-minimalista/page.tsx` | Artigo: Web Design Minimalista. |

#### D) Rotas Autenticadas — Portal do Cliente (`app/portal/*` — Layout com `Footer1`)
| Rota (URL) | Arquivo Fonte | Propósito |
| :--- | :--- | :--- |
| `/portal/dashboard` | `app/portal/dashboard/page.tsx` | **Painel Principal do Cliente**. Executa reconciliação síncrona de pagamentos InfinitePay (`[Sync Settle]`) via `verifyInfinitePayPayment`, carrega dados do cliente (`getClientDashboardData`) e renderiza `PortalDashboardView.tsx` + `FirstLoginPasswordModal.tsx`. |
| `/portal/perfil` | `app/portal/perfil/page.tsx` | Gestão de dados cadastrais, upload de foto para o bucket `avatars` e troca de senha com log LGPD (`PortalProfileView.tsx`). |
| `/portal/chamados` | `app/portal/chamados/page.tsx` | Redireciona (`redirect("/portal/dashboard")`) para a central unificada do painel do cliente. |

#### E) Rotas Autenticadas — Painel Administrativo (`app/admin/*` — Layout com `Footer1`, restrito a `role === "ADMIN"`)
| Rota (URL) | Arquivo Fonte | Propósito |
| :--- | :--- | :--- |
| `/admin/dashboard` | `app/admin/dashboard/page.tsx` | **Painel Executivo MindSite** (`AdminDashboardView.tsx`). Contém 5 abas: Visão Geral (gráfico unificado 12 meses Projetado vs Realizado + gráfico de Despesas), Fluxo de Caixa & Projeção, Triagem de Chamados (com SLA e abertura em nome do cliente), Despesas Operacionais (com comprovantes privados) e Carteira de Clientes. |
| `/admin/clients` | `app/admin/clients/page.tsx` | Listagem geral e busca instantânea da carteira de clientes, projetos, contratos e faturas. |
| `/admin/clients/new` | `app/admin/clients/new/page.tsx` | Cadastro completo de novo cliente no Supabase Auth + Prisma, criação simultânea de múltiplos projetos, cronograma de parcelas de setup e contrato de sustentação, com disparo do e-mail de boas-vindas. |
| `/admin/clients/[id]/edit` | `app/admin/clients/[id]/edit/page.tsx` | **Rota Dinâmica**. Edição de cliente, vínculo de contrato Autentique (`autentiqueDocId` com disparo automático de e-mail de assinatura), gestão de projetos, edição inline de datas de vencimento, baixa manual retroativa de parcelas/faturas, reenvio de e-mail de fatura e emissão de fatura imediata (`IssueInvoiceModal`). |
| `/admin/chamados` | `app/admin/chamados/page.tsx` | Redireciona (`redirect("/admin/dashboard")`). |

#### F) Rotas de API (`app/api/*`)
| Rota (URL) | Método | Arquivo Fonte | Propósito |
| :--- | :--- | :--- | :--- |
| `/api/contact` | `POST` | `app/api/contact/route.ts` | Endpoint REST para captura de leads com validação Zod (`contactLeadSchema`), proteção Honeypot (`_gotcha`) e envio via Resend (`renderLeadEmailHtml`). |
| `/api/webhooks/infinitepay` | `POST`, `GET` | `app/api/webhooks/infinitepay/route.ts` | Webhook público da InfinitePay. Valida autenticidade do pagamento via `verifyInfinitePayPayment` (`payment_check`), liquida `Invoice` e `ContractInstallment`, incrementa `Contract.paidAmount`, grava `WEBHOOK_PAYMENT_CONFIRMED` em `AuditLog` e envia recibo por e-mail. |
| `/api/cron/invoices-lifecycle` | `GET` | `app/api/cron/invoices-lifecycle/route.ts` | Cron oficial diário (`0 11 * * *`). Protegido por `Bearer ${CRON_SECRET}`. Executa `generateUpcomingInvoices()` (cria faturas de Sustentação e Parcelas a $\le 5$ dias do vencimento) e processa a régua automática de cobrança (`ABANDONED_3H`, `D-5`, `D0`, `D+1`, `D+3` + alerta WhatsApp ao admin). |
| `/api/cron/tickets-autoclose` | `GET` | `app/api/cron/tickets-autoclose/route.ts` | Cron oficial horário (`0 * * * *`). Protegido por `Bearer ${CRON_SECRET}`. Encerra automaticamente chamados em `WAITING_CLIENT` sem resposta há $\ge 72$ horas. |
| `/api/cron/billing` | `GET` | `app/api/cron/billing/route.ts` | Rota de cron legada (substituída por `/api/cron/invoices-lifecycle` no `vercel.json`). |
| `/api/dev/mail-preview` | `GET` | `app/api/dev/mail-preview/route.ts` | Visualizador de desenvolvimento para os 9 templates de e-mail (`?template=lead`, `welcome`, `invoice`, `reminder-5d`, `reminder-today`, `reminder-overdue`, `reminder-critical`, `admin-overdue`, `new-project`, `ticket-client`, `ticket-admin`, `contract-signature`). Bloqueado em `NODE_ENV === "production"`. |

---

### 2.3. Mapeamento do `middleware.ts` e Tratamento de Erros (`not-found.tsx`)

1. **`middleware.ts` (Raiz do projeto — Ativo)**:
   - **Matcher:** `"/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm)$).*)"`
   - **Regra 1 (Bypass de Webhooks e Crons):** Se `pathname.startsWith("/api/webhooks")` ou `pathname.startsWith("/api/cron")`, retorna imediatamente `NextResponse.next()` sem instanciar o cliente Supabase.
   - **Regra 2 (Proteção de Rotas Privadas):** Lê o usuário com `supabase.auth.getUser()`. Se `!user` e a rota começar com `/portal` ou `/admin`, redireciona para `/login?redirectTo=${pathname}`.
   - **Regra 3 (Isolamento RBAC do Admin):** Se `user` tentar acessar `/admin*`, verifica `const role = user.app_metadata?.role || user.user_metadata?.role`. Se `role !== "ADMIN"`, redireciona para `/portal/dashboard`.
   - **Regra 4 (Redirecionamento pós-login):** Se `user` já autenticado acessar `/login`, redireciona para `/admin/dashboard` (se `ADMIN`) ou `/portal/dashboard` (se `CLIENT`).
2. **`app/middleware.ts` (Arquivo duplicado inativo)**:
   - Existe um segundo arquivo em `app/middleware.ts` (sem o bypass de `/api/webhooks` e `/api/cron`). No Next.js, apenas o `middleware.ts` na raiz do repositório é executado.
3. **Tratamento de `not-found.tsx` e `error.tsx`**:
   - **`app/not-found.tsx`**: Renderiza `<NotFound />` (`components/other-pages/404/NotFound.tsx`) seguido de `<Footer2 />`. O componente `NotFound.tsx` usa Matter.js (`CommonGravityPermanentObjects`) para derrubar objetos 2D com física na tela 404 e um marquee `"Erro 404"`.
   - **`error.tsx`**: Não existe arquivo `app/error.tsx` ou `app/global-error.tsx` no repositório atualmente; erros de carregamento nas páginas autenticadas são tratados com blocos `try/catch` nos Server Components (`app/portal/dashboard/page.tsx`, `app/admin/dashboard/page.tsx`).

---

## 3. Anatomia Detalhada da Home Page, Menu, Footer & Efeitos Visuais (CRÍTICO)

A rota raiz `/` (`app/page.tsx`) renderiza diretamente o componente `PreviewPage` (`app/preview/page.tsx`), que é envolvido pelo `RootLayout` (`app/layout.tsx`).

Abaixo está a anatomia exata na **ordem estrita de renderização no DOM**:

### 3.1. Providers Globais & Elementos Persistentes (`app/layout.tsx`)

No `app/layout.tsx`, o `<body>` carrega as variáveis das fontes Google `Manrope` (`--font-manrope` $\rightarrow$ `--font-default`) e `JetBrains_Mono` (`--font-jetbrains-mono` $\rightarrow$ `--font-accent`) e envolve toda a aplicação em:

1. **`<TemplateRuntimeProvider>`** (`components/common/TemplateRuntimeProvider.tsx`):
   - Registra `gsap.registerPlugin(ScrollTrigger, CustomEase)` e cria as curvas de easing `"hop"` (`.87, 0, .13, 1`), `"common"` e `"custom"` (`.23, .65, .74, 1.09`).
   - Executa `useViewportHeight()` (`hooks/useViewportHeight.ts`) para atualizar `--vh`.
   - Instancia o **Lenis** (`new Lenis()`), conecta `instance.on("scroll", ScrollTrigger.update)`, configura `ScrollTrigger.scrollerProxy(document.documentElement, ...)` e adiciona `instance.raf(time * 1000)` ao `gsap.ticker`.
   - A cada mudança de `pathname`, força `lenis.scrollTo(0, { immediate: true, force: true })` e `ScrollTrigger.refresh()`.
   - Renderiza em cascata:
     - `<LenisContext.Provider value={lenis}>` (`components/common/LenisContext.tsx`)
     - `<CursorProvider>` (`components/cursor/CursorContext.tsx`)
     - `<BlurScrollRoot>` (`components/animations/BlurScrollRoot.tsx` — injeta `<div className="blur-container">` com 8 camadas `.blur-1` a `.blur-8`)
     - `<div className="mxd-page-transition" />` (cortina de transição de página animada com GSAP `yPercent: -100`)
     - `<CustomCursor />` (`components/cursor/CustomCursor.tsx` — cursor customizado global `#mxd-cursor`)
2. **`<Header1 initialTheme={initialTheme} />`** (`components/headers/Header1.tsx`)
3. **`<MenuRuntimeShell />`** (`components/headers/MenuRuntimeShell.tsx` $\rightarrow$ renderiza `<NavTrigger />` e `<Nav />`)
4. **`{children}`** (no caso de `/`, renderiza `<PreviewPage />`)
5. **`<Analytics />`** (`@vercel/analytics/next`)

---

### 3.2. Header & Menu Fullscreen (`Header1.tsx`, `MenuRuntimeShell.tsx`, `NavTrigger.tsx`, `Nav.tsx`)

- **Logo do Cérebro na Home (Header Superior Fixo):**
  - **Arquivo exato:** `components/headers/Header1.tsx` (linhas 41–64).
  - **Implementação:** Renderiza um `<svg className="mxd-logo__image shrink-0" viewBox="0 0 1737 1638" style={{ fill: 'currentColor', width: '42.4px', height: '40px' }}>` contendo o vetor de circuito/cérebro da MindSite, seguido por `<div className="mxd-logo__text">` com `<TextScramble>Mind</TextScramble><TextScramble>Site</TextScramble>`.
  - **Controles à direita no `Header1.tsx` (linhas 67–115):**
    1. Botão de Login Minimalista (`href="/login"`, ícone SVG pixel-art 16-bit de usuário, `title="Área do Cliente"`).
    2. Botão `"Fale Conosco"` (`href="/contact"`, com `TextScramble` e ícone SVG de carrinho/seta pixelada).
    3. Botão de Tema `<ThemeSwitcher />` (`components/headers/ThemeSwitcher.tsx`), que alterna `color-scheme="light" | "dark"` no `<html>`, grava no `localStorage` e persiste o cookie `template.theme`.
- **Botão Hamburger (`NavTrigger.tsx`):**
  - **Arquivo exato:** `components/headers/NavTrigger.tsx`. Renderiza `.mxd-menu__contain` $>$ `.mxd-menu__toggle` $>$ `a.mxd-menu__hamburger` com duas linhas `.hamburger__line`.
- **Menu Fullscreen Aberto (`Nav.tsx`):**
  - **Arquivo exato:** `components/headers/Nav.tsx` (animado via `hooks/useMxdMenuGsap.ts` e `lib/template/mxdMenuGsap.ts`).
  - **Ícone/Logo do Gatinho Pixel-Art no Menu Aberto:**
    - Está em `components/headers/Nav.tsx` nas **linhas 106–123** (`<div className="mxd-menu__logo">`).
    - O `<svg className="menu-logo__image" viewBox="0 0 42.4 36">` (linhas 109–116) desenha o ícone pixel-art do gatinho/mascote original do template ao lado dos textos `<span ref={headerSlots[0]}>MIND</span>` e `<span ref={headerSlots[1]}>SITE</span>`.
  - **Arte 3D / Vídeo do Menu Aberto:**
    - Está em `components/headers/Nav.tsx` nas **linhas 126–137** (`<div className="mxd-menu__media">`).
    - Renderiza o componente `<AutoplayLoopVideo>` (`components/media/AutoplayLoopVideo.tsx`) com:
      - Poster: `public/video/900x1280_menu.webp`
      - Vídeos: `public/video/900x1280_menu.mp4` e `public/video/900x1280_menu.webm`
      - Há também na linha 128 um comentário legado: `{/* <Image alt="Image" src="/img/gifs/dolores.gif" width="322" height="374" /> */}`.
  - **Itens de Navegação (Accordion Esquerdo — `Nav.tsx` linhas 151–335):**
    - Alimentados por `data/menu.ts`:
      - `/ 01 Início` (`homeLinks`: Início `/`, Contato `/contact` — as demais 10 demos estão comentadas em `data/menu.ts`).
      - `/ 02 Trabalhos` (`worksLinks`: array atualmente vazio/comentado em `data/menu.ts`).
      - `/ 03 Páginas` (`pageLinks`: Sobre o Idealizador `/about-me`, Sobre o time `/about-us`, Serviços `/services`, Preços `/pricing`, Contato `/contact`, Perguntas Frequentes `/faq`, Página 404 `/404`, Página Inicial `/`).
      - `/ 04 Artigos` (`insightLinks`: Blog Padrão `/blog-standard`, Blog Criativo `/blog-creative`, Artigo Único `/blog-article`).
      - `/ 05 Contato` (link direto para `/contact`).
  - **Contatos, Endereço (`Av. Paulista`) e Links de Stack (`Vercel`, `Supabase`, `Github`, etc.):**
    - Estão todos hardcoded na coluna direita do menu em `components/headers/Nav.tsx` (**linhas 337–471**):
      - **Bloco 1 (linhas 340–369):** `contato@mindsite.com.br` e `+55 11 947675814` (nota: o `href` do telefone na linha 359 está `tel:+12127089400`, enquanto o texto visível na linha 365 é `+55 11 947675814`).
      - **Bloco 2 — Endereço `Av. Paulista` (linhas 371–390):**
        ```tsx
        <a ref={contactSlots[2]} className="tag tag-m" href="https://goo.gl/maps/nWXKpGaDPuyH6gxRA" target="_blank">
          <span ref={contactRevealSlots[2]}>
            Av. Paulista, 1000,<br />São Paulo, SP<br />Brasil
          </span>
        </a>
        ```
      - **Bloco 3 — Links de Stack (linhas 391–469):**
        1. `Vercel` (`https://vercel.com/`)
        2. `Supabase` (`https://supabase.com/`)
        3. `Github` (`https://github.com/`)
        4. `Figma Community` (`https://www.figma.com/community`)
        5. `React` (`https://react.dev/`)
  - **Texto `©20` / `©{new Date().getFullYear()}` no Rodapé do Menu Aberto:**
    - Está em `components/headers/Nav.tsx` nas **linhas 474–506** (`<div className="mxd-menu__data">`):
      - Esquerda (`menu-data__left`): `"Feito com [SVG Coração Pixelado] por MINDSITE"` (`href="/about-us"`).
      - Direita (`menu-data__right`, linhas 498–505):
        ```tsx
        <p ref={footerSlots[2]} className="menu-data__text">
          Todos os direitos reservados - MINDSITE
        </p>
        <p ref={footerSlots[3]} className="menu-data__text">
          ©{new Date().getFullYear()}
        </p>
        ```
      - **Por que aparece ou é referenciado como `©20`:** No CSS original (`public/css/main.css`), a caixa `.menu-data__right` / `SplitText` (`footerSplits` em `lib/template/mxdMenuGsap.ts` linha 37, que aplica `SplitText.create(el, { type: "lines", mask: "lines" })`) pode truncar ou mascarar a largura do elemento dependendo do momento em que a fonte carrega, ou exibir os primeiros caracteres `©20...` se o container sofrer overflow horizontal.

---

### 3.3. Ordem Exata das Seções da Home Page (`app/preview/page.tsx`)

O componente `PreviewPage` (`app/preview/page.tsx`) renderiza exatamente **8 seções** seguidas pelo **`Footer1`**:

```tsx
<Hero />
<DemoGrid />
<ResponsivePromo />
<ContentPagesStack />
<InnerPagesSlider />
<Components />
<FeaturesCards />
<DemoCTA />
<Footer1 />
```

#### Seção 1: Hero & Efeito de Rastro do Mouse (`components/preview/Hero.tsx`)
- **Arquivo da Seção:** `components/preview/Hero.tsx`.
- **Componente Responsável pelo Rastro de Imagens no Mouse:** `CommonCursorTrailTransparent` (e seus subcomponentes `CommonCursorTrailWrapper`, `CommonCursorTrailContent`, `CommonCursorTrailImage`) definidos em `components/animations/CommonCursorTrailTransparent.tsx`.
- **De onde vêm as imagens atuais:** Passadas diretamente como 9 elementos `<CommonCursorTrailImage>` dentro de `components/preview/Hero.tsx` (linhas 23–94), apontando para a pasta `public/img/cursor-trail-transparent/`:
  1. `/img/cursor-trail-transparent/01_trail.webp` (`400x521`)
  2. `/img/cursor-trail-transparent/02_trail.webp` (`412x400`)
  3. `/img/cursor-trail-transparent/03_trail.webp` (`485x400`)
  4. `/img/cursor-trail-transparent/04_trail.webp` (`530x400`)
  5. `/img/cursor-trail-transparent/05_trail.webp` (`400x520`)
  6. `/img/cursor-trail-transparent/06_trail.webp` (`407x400`)
  7. `/img/cursor-trail-transparent/07_trail.webp` (`400x480`)
  8. `/img/cursor-trail-transparent/08_trail.webp` (`637x400`)
  9. `/img/cursor-trail-transparent/09_trail.webp` (`400x992`)
  *(Nota: existem também as pastas `public/img/cursor-trail/` e `public/img/demo/trail/` usadas em outras demos de `app/(homes)/`).*
- **Como funciona e quais bibliotecas controlam a animação:**
  - Controlado por **GSAP (`gsap.timeline()`)** + loop nativo `window.requestAnimationFrame` + listener `pointermove` em `components/animations/CommonCursorTrailTransparent.tsx`.
  - Calcula a interpolação linear (`lerp` com fator `0.14`) entre a posição do cursor (`mousePos`) e a posição em cache (`cachedPos`). Quando a distância euclidiana (`Math.hypot`) ultrapassa `threshold = 120` pixels, dispara `showNext(dx, dy)` na próxima imagem do buffer circular (`currentIndex = (currentIndex + 1) % images.length`), animando posição `(x, y)`, rotação (`gsap.utils.clamp(-14, 14, -(dx + dy) * 0.3)`), `ease: "expo.out"` (1s) e encolhimento `scale: 0` após `0.55s`.
- **Textos do Hero:** Subtítulo `"Sites de nova geração"` (`SmoothAnchorLink` para `#demo` com `TextScramble`) e `<h1>` `"Faça seu trabalho se destacar"` (`CommonAnimatedText` com `animation="splitLinesLoad"`).

#### Seção 2: Vitrine de Templates — Cards & Cursor Customizado (`components/preview/DemoGrid.tsx`)
- **Arquivo da Seção:** `components/preview/DemoGrid.tsx` (`<BlurSection id="demo">`).
- **Componentes Internos:** `DemoGrid` (principal), `DesktopCategoryCarousel` (carrossel por categoria com paginação de 2 em 2 no desktop e 1 em 1 no mobile `< 768px`, separado por `DesktopSeparator`) e `TemplateCard` (card individual do template).
- **Cursor Customizado (`"Analisar Projeto"`):**
  - No componente `TemplateCard` (`components/preview/DemoGrid.tsx`, linhas 158–163), o `<Link>` recebe:
    ```tsx
    className="active-cursor-permanent"
    data-cursor-text="Analisar Projeto"
    ```
  - O componente global `<CustomCursor />` (`components/cursor/CustomCursor.tsx`) usa a função `resolveCursorHitFromTarget(event.target)` (`lib/template/cursorHitTest.ts`, linhas 50–58) a cada `pointermove`. Ao detectar a classe `.active-cursor-permanent` e o atributo `data-cursor-text="Analisar Projeto"`, expande a bolinha do cursor (`.mxd-cursor__dot.active-permanent.expand`) e exibe o rótulo `"Analisar Projeto"` (`.mxd-cursor__text.show.permanent`).
- **Filtros / Categorias Existentes:**
  - Não há barra de filtro por abas clicáveis; as categorias são renderizadas verticalmente em sequência (se `category.templates.length > 0`), cada uma com seu próprio carrossel horizontal controlado por setas SVG (`handlePrev` / `handleNext`).
  - Categorias definidas na constante `PORTFOLIO_CATEGORIES` (`components/preview/DemoGrid.tsx`, linhas 24–151):
    1. **`Corporate & Hubs`** (10 templates: Agência Digital, Portfólio Freelancer, Agência Criativa, Empresa Inovadora, Portfólio de Impacto, Estúdio de Design, Portfólio Completo, Portfólio Pessoal, Estúdio Web, Designer Digital). *Nota: "Agência Digital" e "Portfólio Freelancer" renderizam `<video autoPlay loop muted>` com `capa_8.webm/.mp4` e `capa_4.webm/.mp4`.*
    2. **`Essencial`** (2 templates: Dottoressa, Web Clinic).
    3. **`Biotech & Organic`** (2 templates: Cosmic, AuraVita).
    4. **`Deep-Tech`** (0 templates — oculto na renderização pois `templates.length === 0`).
    5. **`E-commerce`** (0 templates em `DemoGrid.tsx` — oculto na renderização).
    6. **`Criadores & Portfólio`** (1 template: Nightfolio — renderizado centralizado sem setas).
- **De onde vêm os dados dos templates:**
  - Vêm de **duas fontes estáticas TypeScript** (não há tabela `templates` no Supabase/Prisma):
    1. `components/preview/DemoGrid.tsx` (`PORTFOLIO_CATEGORIES`, linhas 24–151): define os cards exibidos na Home (`name`, `image`, `videoWebm`, `videoMp4`, `href: "/preview/..."`, `tags`).
    2. `data/templates.ts` (`templatesData`, linhas 13–142): define os metadados e o `hostedUrl` consumidos pela rota dinâmica `/preview/[slug]` (`app/preview/[slug]/page.tsx`).

#### Seção 3: Seção Mobile / Performance (`components/preview/ResponsivePromo.tsx`)
- **Arquivo da Seção:** `components/preview/ResponsivePromo.tsx`.
- **Estrutura:**
  - Coluna esquerda: texto manifesto `"Arquiteturas pixel-perfect com engenharia de ponta. Garantimos zero degradação de performance ou layout em qualquer breakpoint ou dispositivo."` e 4 ícones Phosphor animados em lote (`CommonCardBatchAnimated`): **Celular** (`ph-device-mobile-camera`), **Tablet** (`ph-device-tablet-camera`), **Notebook** (`ph-laptop`) e **Desktop** (`ph-desktop`).
  - Coluna direita: imagem dos smartphones `/img/demo/01_resp-img.webp` (`1200x767`).
  - Parte inferior: Marquee horizontal infinito (`initCtaMarqueeToRight` de `lib/template/ctaMarqueeEffects.ts`) alternando as palavras `"Performance/"` e `"Escalabilidade/"`.

#### Seção 4: Pilha de Cards Fullscreen — Blog & Grids (`components/preview/ContentPagesStack.tsx`)
- **Arquivo da Seção:** `components/preview/ContentPagesStack.tsx`.
- **Motor de Animação:** Usa `CommonLandingStack` (`components/animations/CommonLandingStack.tsx`), que cria `ScrollTrigger` com `pin: true`, reduz a escala/opacidade do card anterior (`scale: 1 - self.progress * 0.15`) e faz zoom-out na imagem (`scale: 1.4` $\rightarrow$ `1.0`) enquanto o próximo card sobe por cima:
  - **Card 01:** `"01 / Motores de Blog"` $\rightarrow$ `"Arquitetura de Blog"` (link para `/blog-creative`, imagem `/img/demo/01_pages-img.webp`).
  - **Card 02:** `"02 / Vitrines Digitais"` $\rightarrow$ `"Grids de Alta Precisão"` (link para `/works-default`, imagem `/img/demo/02_pages-img.webp`).

#### Seção 5: Seção de Páginas Internas / Erro 404 (`components/preview/InnerPagesSlider.tsx`)
- **Arquivo da Seção:** `components/preview/InnerPagesSlider.tsx`.
- **Motor do Carrossel:** Usa **Swiper** (`swiper/react` com módulos `Autoplay`, `Keyboard`, `Navigation`, `Parallax`), configurado com `slidesPerView: 3` no desktop (`>= 768px`), `centeredSlides: true`, `loop: true`, `parallax: true` e refresh automático do `ScrollTrigger` (`onAfterInit`, `onResize`, `onBreakpoint`).
- **Slides (constante `INNER_PAGES_SLIDES`, linhas 19–92):**
  1. `Serviços` (`/services` — `/img/demo/inner/03_services.webp`)
  2. `Planos de Preço` (`/pricing` — `/img/demo/inner/05_pricing.webp`)
  3. `Nossa Equipe` (`/team` — `/img/demo/inner/04_team.webp`)
  4. `Sobre Mim` (`/about-me` — `/img/demo/inner/01_about-me.webp`)
  5. `Sobre Nós` (`/about-us` — `/img/demo/inner/02_about-us.webp`)
  6. **`Erro 404`** (`/404` — `/img/demo/inner/08_404.webp`)
  7. `Página de FAQ` (`/faq` — `/img/demo/inner/06_faq.webp`)
  8. `Contato` (`/contact` — `/img/demo/inner/07_contact.webp`)

#### Seção 6: Seção Engenharia Modular — Nuvens 3D & Marquees (`components/preview/Components.tsx`)
- **Arquivo da Seção:** `components/preview/Components.tsx`.
- **Como as Nuvens 3D são renderizadas:**
  - **Não** utilizam Three.js, WebGL ou shaders em tempo real. São **duas imagens estáticas WebP renderizadas em 3D com transparência** posicionadas ao redor do título `"Engenharia Modular"` dentro de `.mxd-demo-components__wrap` (linhas 127–153):
    1. `obj-01`: `/img/demo/01_comp-img.webp` (`600x251`) com classe `.mxd-move-slow` (animação CSS keyframes `fluctuateSlow` em `public/css/main.css` que faz a nuvem flutuar suavemente no eixo Y) e entrada GSAP `CommonScrollAnimated` (`animation="inUp"`).
    2. `obj-02`: `/img/demo/02_comp-img.webp` (`485x203`) com classe `.mxd-move-slow` e entrada GSAP `inUp`.
- **Onde estão os textos laterais (Tags de Engenharia):**
  - Estão em `components/preview/Components.tsx` nas **linhas 170–259** (`<div className="mxd-demo-components__tags">`), divididos em duas colunas `.tags-column` de 6 tags cada:
    - Coluna 1: `Arquitetura Escalável`, `Performance Extrema`, `Código Modular`, `Componentes Isolados`, `Animações Nativas`, `Integração Contínua`.
    - Coluna 2: `Otimização de Render`, `Acessibilidade`, `Padrões W3C`, `Clean Code`, `Lógica de UI`, `APIs Resilientes`.
- **Onde estão os cards/imagens acima e abaixo dela:**
  - Acima do título (linhas 30–124): Marquee GSAP para a esquerda (`initCtaMarqueeToLeft`) com 8 imagens de componentes (`/img/demo/components/cmp-01.webp` até `cmp-08.webp`).
  - Abaixo do título (linhas 262–356): Marquee GSAP para a direita (`initCtaMarqueeToRight`) com 8 imagens de componentes (`/img/demo/components/cmp-09.webp` até `cmp-16.webp`).

#### Seção 7: Seção Qualidade Técnica (`components/preview/FeaturesCards.tsx`)
- **Arquivo Exato:** `components/preview/FeaturesCards.tsx`.
- **Componentes e Conteúdo:**
  - Título `"Padrão de Qualidade Técnica MindSite"` (link com `data-cursor-text="Ver mais"` para `/index-branding-studio`) e subtítulo descritivo.
  - Bento Grid de 4 cards (`mxd-niche-cards landing-features-cards`) animados via `CommonCardBatchAnimated`:
    1. **Modo Dia / Noite** (`/img/demo/01_fea-img.webp` — tags: `Escolha de Tema`, `Interativo`, `Experiência`).
    2. **Interfaces Dinâmicas e Fluidas** (`/img/demo/02_fea-img.webp` — tags: `Design`, `Layouts`, `Visual`, `Componentes`, `Vitrine`).
    3. **Excelência em código** (`/img/demo/03_fea-img.webp` — tags: `Limpo`, `Confiável`, `Validado`).
    4. **Animações com GSAP** (`/img/demo/04_fea-img.webp` — tags: `Movimento`, `Suave`, `Interativo`).

#### Seção 8: CTA Final (`components/preview/DemoCTA.tsx`)
- **Arquivo Exato:** `components/preview/DemoCTA.tsx` (`<BlurSection id="purchase">`).
- **Conteúdo:**
  - Headline `<h2>`: `"Arquitetura de ponta para escalar seu ecossistema digital"` envolvida em `<a href="/pricing" target="_blank" className="active-cursor-accent" data-cursor-text="Inicie o Projeto">`.
  - Botão CTA: `"Inicie seu projeto"` (`href="/pricing"`, `target="_blank"`, com ícone SVG pixel-art de carrinho/seta).

---

### 3.4. Footer Principal da Home (`components/footers/Footer1.tsx` e `data/footer.ts`)

- **Arquivo do Footer:** `components/footers/Footer1.tsx` (dados importados de `data/footer.ts`).
- **Onde estão as Nuvens de Background e Foreground do Footer:**
  - Definidas em `data/footer.ts` (`footer1BackgroundImages` e `footer1ForegroundImages`) e renderizadas nas linhas 24–35 e 254–265 de `Footer1.tsx`:
    - Background: `/img/demo/clouds-01.webp` (`1400x469`) e `/img/demo/clouds-02.webp` (`1200x401`).
    - Foreground (sobreposto à base das letras gigantes): `/img/demo/clouds-03.webp` (`1200x374`).
- **Onde está a Arte Planetária + Tipografia Gigante `MINDSITE`:**
  - Está em `components/footers/Footer1.tsx` nas **linhas 199–250** (`<div className="mxd-footer__fw-mark mxd-grid-item">`):
    - **Planeta 1 (Esquerda/Topo):** `<div className="mxd-footer__planet01">` renderizando `/img/demo/planet-01.webp` (`400x404`, classe `.mxd-move-slow`).
    - **Tipografia Gigante `MINDSITE`:** `<a className="fw-mark__content" href="https://mindsite.com.br/works-default" target="_blank">` contendo `<CommonAnimatedText as="span" className="anim-uni-chars" animation="animChars">MINDSITE</CommonAnimatedText>`.
    - **Planeta 2 (Direita):** `<div className="mxd-footer__planet02">` renderizando `/img/demo/planet-02.webp` (`250x255`, classe `.mxd-move`).
- **Botões do Topo Esquerdo do `Footer1.tsx` (linhas 84–125):**
  1. `"Agende uma consultoria"` (`href="/pricing"`, `target="_blank"`).
  2. `"Escale seu produto"` (`<SmoothAnchorLink targetId="demo">` — rola suavemente para a vitrine `#demo`).
- **Lista Exata de Todos os Links do `Footer1.tsx` (alimentados por `footer1NavColumns` em `data/footer.ts`):**
  - **Coluna 1 (`/ Páginas Iniciais` — importa `homeLinks` de `data/menu.ts`):**
    - `Início` $\rightarrow$ `/`
    - `Contato` $\rightarrow$ `/contact`
  - **Coluna 2 (`/ Portfólio` — importa `worksLinks` de `data/menu.ts`):**
    - *(Atualmente vazia pois todos os itens de `worksLinks` estão comentados em `data/menu.ts` linhas 20–25).*
  - **Coluna 3 (`/ Artigos & Insights` — importa `insightLinks` de `data/menu.ts`):**
    - `Blog Padrão` $\rightarrow$ `/blog-standard`
    - `Blog Criativo` $\rightarrow$ `/blog-creative`
    - `Artigo Único` $\rightarrow$ `/blog-article`
  - **Coluna 4 (`/ Páginas Internas` — `footer1InnerPageLinks` em `data/footer.ts` linhas 5–14):**
    - `Sobre Mim` $\rightarrow$ `/about-me`
    - `Sobre Nós` $\rightarrow$ `/about-us`
    - `Serviços` $\rightarrow$ `/services`
    - `Nossa Equipe` $\rightarrow$ `/team`
    - `Preços` $\rightarrow$ `/pricing`
    - `Perguntas Frequentes` $\rightarrow$ `/faq`
    - `Página 404` $\rightarrow$ `/404`
    - `Contato` $\rightarrow$ `/contact`
- **Nota sobre `Footer2.tsx` (`components/footers/Footer2.tsx`):**
  - Usado nas páginas internas (`app/(other-pages)/layout.tsx`, `app/(blogs)/layout.tsx`, `app/(projects)/layout.tsx` e `app/not-found.tsx`).
  - Exibe as colunas `/ Navegação`, `/ Contato` (`contato@mindsite.com.br`, `+55 11 947675814`), `/ Informações` (`Planos`, `Perguntas Frequentes`) e `/ Ecossistema` (`[01] Vercel`, `[02] Supabase`, `[03] GitHub`, `[04] Figma Community`, `[05] React`), além da tipografia gigante `MINDSITE` (sem os planetas/nuvens do `Footer1`).

---

## 4. Arquitetura das Vitrines, Templates & Slugs

### 4.1. Funcionamento da Rota Dinâmica `/preview/[slug]` (`app/preview/[slug]/page.tsx`)

1. A rota `app/preview/[slug]/page.tsx` é um Server Component assíncrono que recebe `params: Promise<{ slug: string }>` (padrão Next.js 16) e busca o registro em `templatesData` (`data/templates.ts`). Se não encontrar, invoca `notFound()`.
2. **Isolamento de CSS/Fontes e Neutralização do `RootLayout`:**
   - Como `/preview/[slug]` herda o `app/layout.tsx` (que monta `Header1`, `MenuRuntimeShell`, `CustomCursor` e `mxd-page-transition`), a página injeta uma tag `<style dangerouslySetInnerHTML>` (linhas 33–200) que força:
     - `html, body { overflow: hidden !important; width: 100% !important; height: 100% !important; }`
     - `.mxd-header, .mxd-menu, .mxd-menu__contain, .mxd-cursor, #mxd-cursor, .mxd-page-transition { display: none !important; visibility: hidden !important; pointer-events: none !important; }`
3. **Estrutura da Tela de Preview:**
   - Renderiza um container fixo `100vw x 100vh` (`z-index: 99999`, fundo `#0f0f0f`) contendo:
     - **TopBar (`64px` de altura, fundo `#171719`):** Link `"← Voltar à Vitrine"` (`href="/"`), categoria (`template.category`), nome (`template.title`) e botão CTA `"Contratar este Template"` (`href="/contact?service=template&ref=${template.slug}"`).
     - **Sandbox Iframe (`calc(100vh - 64px)`):** `<iframe src={template.hostedUrl} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals" />`.

---

### 4.2. Lista Completa de Todos os 19 Templates Cadastrados (`data/templates.ts` vs `DemoGrid.tsx`)

| # | Nome (`title`) | Slug (`slug`) | Categoria (`category`) | `hostedUrl` (`data/templates.ts`) | Exibido na Home (`DemoGrid.tsx`)? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Web Clinic** | `web-clinic` | `Essencial` | `https://webclinic.mindsite.com.br` | Sim (`/img/demo/screens/web-clinic.webp`) |
| 2 | **Cosmic** | `cosmic` | `Biotech & Organic` | `https://cosmic.mindsite.com.br` | Sim (`/img/demo/screens/cosmic1.webp`) |
| 3 | **Dottoressa** | `dottoressa` | `Essencial` | `https://dottoressa.mindsite.com.br` | Sim (`/img/demo/screens/dottoressa.webp`) |
| 4 | **AuraVita** | `auravita` | `Biotech & Organic` | `https://template-auravita.mindsite.com.br` | Sim (`/img/demo/screens/auravita.webp`) |
| 5 | **Instituto Xamã** | `instituto-xama` | `Biotech & Organic` | `https://xama.mindsite.com.br` | Não listado em `DemoGrid.tsx` |
| 6 | **Instituto Kokopelli** | `instituto-kokopelli` | `Biotech & Organic` | `https://kokopelli.mindsite.com.br` | Não listado em `DemoGrid.tsx` |
| 7 | **Rei da Pimenta** | `rei-da-pimenta` | `E-commerce` | `https://reidapimenta.mindsite.com.br` | Não listado em `DemoGrid.tsx` |
| 8 | **Dra Francis Koller** | `dra-francis-koller` | `Criadores & Portfólio` | `https://doctoreza.mindsite.com.br` | Não listado em `DemoGrid.tsx` |
| 9 | **Nightfolio** | `nightfolio` | `Criadores & Portfólio` | `https://nightfolio.mindsite.com.br` | Sim (`/img/demo/screens/nightfolio.webp`) |
| 10 | **Agência Criativa** | `branding-studio` | `Corporate & Hubs` | `/index-branding-studio` | Sim (`/img/demo/screens/01.webp`) |
| 11 | **Empresa Inovadora** | `software-company` | `Corporate & Hubs` | `/index-software-development-company` | Sim (`/img/demo/screens/02.webp`) |
| 12 | **Portfólio de Impacto** | `creative-agency` | `Corporate & Hubs` | `/index-creative-agency` | Sim (`/img/demo/screens/03.webp`) |
| 13 | **Portfólio Freelancer** | `freelancer-portfolio` | `Corporate & Hubs` | `/index-freelancer-portfolio` | Sim (`04.webp` + vídeo `capa_4.webm/.mp4`) |
| 14 | **Estúdio de Design** | `design-studio` | `Corporate & Hubs` | `/index-design-studio` | Sim (`/img/demo/screens/05.webp`) |
| 15 | **Portfólio Completo** | `web-developer` | `Corporate & Hubs` | `/index-web-developer` | Sim (`/img/demo/screens/06.webp`) |
| 16 | **Portfólio Pessoal** | `personal-portfolio` | `Corporate & Hubs` | `/index-personal-portfolio` | Sim (`/img/demo/screens/07.webp`) |
| 17 | **Agência Digital** | `digital-agency` | `Corporate & Hubs` | `/index-digital-agency` | Sim (`08.webp` + vídeo `capa_8.webm/.mp4`) |
| 18 | **Estúdio Web** | `web-studio` | `Corporate & Hubs` | `/index-web-studio` | Sim (`/img/demo/screens/09.webp`) |
| 19 | **Designer Digital** | `digital-designer` | `Corporate & Hubs` | `/index-digital-designer` | Sim (`/img/demo/screens/10.webp`) |

---

### 4.3. Vínculo entre Slugs dos Templates e Fluxo de Compra / Orçamento

- Na TopBar de `/preview/[slug]` (`app/preview/[slug]/page.tsx`, linha 301), o botão `"Contratar este Template"` direciona para:
  ```text
  /contact?service=template&ref=${template.slug}
  ```
- **Observação Técnica Importante:** Ao inspecionar `app/(other-pages)/contact/page.tsx` e `components/other-pages/contact/ContactForm.tsx`, o formulário de contato atualmente **não lê** `useSearchParams()` para pré-preencher o campo `message` com os parâmetros `service` e `ref` da URL. O usuário cai na página `/contact` e preenche manualmente os campos `name`, `company`, `email`, `phone` e `message`. Não há checkout direto self-service na vitrine pública; a contratação é consultiva e o cadastro do projeto/contrato é feito pelo administrador em `/admin/clients/new` ou `/admin/clients/[id]/edit`.

---

## 5. Área Logada (Portal do Cliente / Admin) & Autenticação

### 5.1. Fluxo de Autenticação, Sessões e Papéis (RBAC)

- **Provedor:** Supabase Auth (`@supabase/ssr` + `@supabase/supabase-js`).
- **Login (`app/actions/auth.ts` $\rightarrow$ `signInWithEmail`):**
  1. Chama `supabase.auth.signInWithPassword({ email, password })`.
  2. Lê a role do JWT em `data.user.app_metadata?.role` (fallback para `CLIENT`).
  3. Executa `prisma.user.upsert` garantindo sincronia entre `auth.users` do Supabase e a tabela relacional `public.users` do Prisma.
  4. Redireciona `ADMIN` para `/admin/dashboard` e `CLIENT` para `/portal/dashboard` (ou `redirectTo`).
- **Primeiro Acesso / Troca de Senha Obrigatória (`app/portal/dashboard/FirstLoginPasswordModal.tsx`):**
  - Quando o Admin cria um cliente em `createClientWithProjectsAction` (`app/actions/adminClients.ts`), define `user_metadata: { must_change_password: true }`.
  - Ao logar no Portal, `app/portal/dashboard/page.tsx` detecta `mustChangePassword` e abre o modal bloqueante `FirstLoginPasswordModal.tsx`, que atualiza a senha via `completeFirstLoginPasswordChangeAction` (`app/actions/portal.ts`) e limpa a flag.

---

### 5.2. Funcionalidades Implementadas no Portal do Cliente (`app/portal/*`)

1. **`app/portal/dashboard/page.tsx` (Server Component):**
   - **Reconciliação Síncrona de Retorno InfinitePay (`[Sync Settle]`):** Quando a InfinitePay redireciona o cliente de volta para `/portal/dashboard?payment=success&order_nsu=...&transaction_nsu=...&slug=...`, o Server Component consulta a API oficial `verifyInfinitePayPayment` (`POST https://api.infinitepay.io/invoices/public/checkout/payment_check`) antes de renderizar a página. Se `verified && paid`, liquida atomicamente a `Invoice` (`PAID`), as `ContractInstallment` vinculadas e incrementa `Contract.paidAmount`.
2. **`app/portal/dashboard/PortalDashboardView.tsx` (Client Component Principal):**
   - **Header do Cliente:** Avatar, saudação, seletor de projeto ativo (quando o cliente possui múltiplos projetos), link para `/portal/perfil` e botão `Sair`.
   - **Card de Assinatura Digital Autentique:** Se o cliente possuir `autentiqueDocId`, consulta em tempo real via GraphQL (`getAutentiqueDocument` em `lib/integrations/autentique.ts`) se o contrato está pendente (`ASSINAR CONTRATO DIGITALMENTE`) ou assinado (`BAIXAR CONTRATO ASSINADO`).
   - **Módulo Financeiro:**
     - Card de destaque da fatura ativa (`PENDING` ou `OVERDUE`, seguindo a Regra Estrita D+1 em `America/Sao_Paulo`), com botão `"PAGAR AGORA (PIX / CARTÃO) →"`, modal `"Visualizar Fatura"` (discriminando itens da fatura), cópia de código Pix e download de comprovante.
     - Auto-emissão de fatura em lote (`clientSelfIssueInvoiceAction` em `app/actions/portal.ts`): permite ao cliente consolidar parcelas `SCHEDULED` + mensalidade de sustentação do mês vigente em um único checkout InfinitePay e redireciona imediatamente para a URL de pagamento.
     - Tabelas de Próximos Lançamentos / Parcelas Programadas e Histórico de Faturas Emitidas.
   - **Módulo de Chamados Técnicos com SLA:**
     - Abertura de novo chamado (`createTicketAction` em `app/actions/tickets.ts`) com upload postergado de múltiplos anexos (até 5 arquivos, máx. 10MB cada) para o bucket privado `ticket-attachments`.
     - Contagem regressiva de SLA por categoria (`BASIC`: 24h, `INTERMEDIATE`: 72h, `ADVANCED`: 168h), com pausa automática do relógio quando o chamado entra em `WAITING_CLIENT`.
     - Timeline de mensagens (`addClientTicketCommentAction`), visualização de anexos via Signed URLs de 3600s (`getAttachmentSignedUrlAction`), botão de **Aprovar / Homologar Solução** (`approveTicketResolutionAction`) e modal de **Reabrir Chamado** (`reopenTicketAction`).
3. **`app/portal/perfil/PortalProfileView.tsx`:**
   - Edição de nome, e-mail secundário, telefone, endereço, upload de avatar (`avatars` bucket) e redefinição de senha com gravação em `audit_logs`.

---

### 5.3. Funcionalidades Implementadas no Painel Administrativo (`app/admin/*`)

1. **`app/admin/dashboard/AdminDashboardView.tsx`:**
   - **Header Executivo:** Botões alinhados à direita (`Lançar Despesa`, `+ Novo Cliente`, `Sair [→`).
   - **4 Cards KPI no Topo:** MRR (Recorrência Mensal), Receita Projetada (12 Meses), Faturas em Atraso e Fila de Chamados.
   - **Aba 1 (`OVERVIEW` — Visão Geral):**
     - Distribuição de assinantes por plano de sustentação (`Essential`, `Development`, `Advanced`, `Custom`) e resumo de chamados por status.
     - **Gráfico Unificado de Receita 12 Meses (`src/components/admin/RealizedRevenueChart.tsx`):** Janela móvel de `-6` meses passados + mês atual + `+5` meses futuros comparando **Barra 1 (Projetado / Meta)** vs **Barra 2 (Realizado Líquido por `paidAt` em `America/Sao_Paulo`)**, com tooltip de `%` de atingimento.
     - **Gráfico Comparativo de Despesas Operacionais:** Previsto/Orçado vs Realizado/Pago mês a mês.
   - **Aba 2 (`FINANCE` — Fluxo de Caixa & Projeção):** Recebíveis programados por milestone (30, 60, 90, 120 dias) e tabela financeira por cliente com atalho para **Emitir Fatura Imediata** (`components/admin/IssueInvoiceModal.tsx`).
   - **Aba 3 (`TICKETS` — Triagem de Chamados):** Abertura de chamado em nome do cliente (`createTicketForClientAction`), reclassificação dinâmica de categoria/SLA (`reclassifyTicketAction`), mudança de status, thread de comentários com notificação por e-mail e modal de conclusão/solicitação de homologação com anexos (`setTicketAwaitingClientAction`).
   - **Aba 4 (`EXPENSES` — Despesas Operacionais):** Lançamento de despesas em `BRL` ou `USD` (com câmbio PTAX), filtros por período e status, modal **"Dar Baixa"** com data retroativa (`parseLocalDate`), valor efetivamente pago e upload de comprovante para o bucket privado `expense-receipts` (`settleExpenseWithReceiptAction`), visualização via Signed URL (`getExpenseReceiptSignedUrlAction`) e edição completa.
   - **Aba 5 (`CLIENTS` — Carteira de Clientes):** Busca instantânea multi-critério (incluindo número de fatura `#INV-XXXXXX`), emissão de fatura contextual, redefinição de senha do cliente e atalho para edição.
2. **`app/admin/clients/[id]/edit/page.tsx`:**
   - Edição cadastral completa com validação de CPF/CNPJ (`lib/validators.ts`).
   - Campo **ID do Documento no Autentique (`autentiqueDocId`)**: ao preencher pela primeira vez ou alterar o ID, `updateClientAction` consulta o Autentique via GraphQL e dispara automaticamente o e-mail transacional `"ASSINAR CONTRATO DIGITALMENTE →"` (`lib/mail/contractSignatureTemplate.ts`).
   - Gestão de múltiplos projetos por cliente, pausa/reativação/encerramento de contratos de sustentação (`updateContractStatusAction`), adição de parcelas, edição inline de datas de vencimento (`✎`) em parcelas, faturas e vigência de sustentação.
   - Modal **"Dar Baixa"** em parcelas de contrato (com data efetiva retroativa e método de pagamento, liquidando ou criando `Invoice` vinculada).
   - Na tabela **Faturas Emitidas (`#INV-XXXXXX`)**: botões **"Dar Baixa"** (`settleInvoiceManuallyAction`), **"Reenviar E-mail"** (`resendInvoiceEmailAction`), `"Checkout InfinitePay"` e `"Comprovante"`.
   - Modal unificado **`IssueInvoiceModal`** com checkboxes de Sustentação Mensal, Parcelas `SCHEDULED`, Serviço/Taxa Extra avulso e seletor de vencimento (`Hoje`, `Em 24h`, `Em 3 dias` e `📅 Data Específica`).

---

## 6. Banco de Dados, Server Actions & Storage

### 6.1. Schema Completo do Banco de Dados (`prisma/schema.prisma`)

O banco PostgreSQL no Supabase é mapeado por **9 models** e **10 enums** no `prisma/schema.prisma`:

| Model Prisma | Tabela SQL (`@@map`) | Colunas Principais | Relacionamentos |
| :--- | :--- | :--- | :--- |
| **`User`** | `users` | `id` (UUID PK), `email` (unique), `secondaryEmail`, `fullName`, `companyName`, `phone`, `document`, `address`, `avatarUrl`, `autentiqueDocId`, `role` (`ADMIN` \| `CLIENT`), `createdAt`, `updatedAt` | `1:N` com `Project`, `Ticket`, `Contract`, `Invoice`, `AuditLog` |
| **`Project`** | `projects` | `id` (UUID PK), `name`, `slug` (unique), `domain`, `stagingUrl`, `description`, `isActive`, `userId` (FK), `createdAt`, `updatedAt` | `N:1` com `User` (`onDelete: Cascade`); `1:N` com `Ticket`, `Contract` |
| **`Ticket`** | `tickets` | `id` (UUID PK), `ticketNumber` (autoincrement), `title`, `description`, `category` (`BASIC` \| `INTERMEDIATE` \| `ADVANCED`), `status` (`OPEN` \| `IN_PROGRESS` \| `WAITING_CLIENT` \| `RESOLVED` \| `CANCELLED`), `slaHours`, `slaDueAt`, `resolvedAt`, `slaPausedAt`, `slaTotalPausedSeconds`, `reopenReason`, `userId` (FK), `projectId` (FK) | `N:1` com `User` e `Project`; `1:N` com `TicketAttachment` e `TicketComment` |
| **`TicketAttachment`** | `ticket_attachments` | `id` (UUID PK), `fileName`, `fileUrl`, `fileSize`, `mimeType`, `ticketId` (FK), `createdAt` | `N:1` com `Ticket` (`onDelete: Cascade`) |
| **`TicketComment`** | `ticket_comments` | `id` (UUID PK), `message`, `authorName`, `isAdmin`, `attachments` (`String[]`), `ticketId` (FK), `createdAt` | `N:1` com `Ticket` (`onDelete: Cascade`) |
| **`Contract`** | `contracts` | `id` (UUID PK), `contractNumber`, `title`, `contractType` (`SUSTAINABILITY` \| `PROJECT_DEV` \| `HYBRID`), `status` (`ACTIVE` \| `COMPLETED` \| `SUSPENDED` \| `CANCELLED`), `totalAmount` (`Decimal(12,2)`), `paidAmount` (`Decimal(12,2)`), `startDate`, `endDate`, `autentiqueDocId`, `notes`, `userId` (FK), `projectId` (FK) | `N:1` com `User` e `Project`; `1:N` com `ContractInstallment` |
| **`ContractInstallment`** | `contract_installments` | `id` (UUID PK), `installmentNumber`, `amount` (`Decimal(12,2)`), `scheduledDate`, `status` (`SCHEDULED` \| `BILLED` \| `PAID` \| `CANCELLED`), `description`, `contractId` (FK), `invoiceItemId` (FK unique nullable) | `N:1` com `Contract`; `1:1` opcional com `InvoiceItem` (`onDelete: SetNull`) |
| **`Invoice`** | `invoices` | `id` (UUID PK), `invoiceNumber` (unique — `order_nsu`), `dueDate`, `totalAmount` (`Decimal(12,2)`), `status` (`DRAFT` \| `PENDING` \| `PAID` \| `OVERDUE` \| `CANCELLED`), `paymentMethod` (`PIX` \| `BOLETO` \| `CREDIT_CARD` \| `MANUAL_TRANSFER`), `gatewayPaymentId` (unique), `gatewayInvoiceUrl`, `receiptUrl`, `pixQrCode`, `pixCopyPaste`, `paidAt`, flags booleanas (`reminder5DaysSent`, `dueDaySent`, `overdue1DaySent`, `critical2DaysSent`), timestamps da régua (`reminderSentAt`, `dueTodaySentAt`, `overdueSentAt`, `criticalOverdueSentAt`, `adminAlertSentAt`), `userId` (FK) | `N:1` com `User`; `1:N` com `InvoiceItem` |
| **`InvoiceItem`** | `invoice_items` | `id` (UUID PK), `description`, `amount` (`Decimal(12,2)`), `invoiceId` (FK), `createdAt` | `N:1` com `Invoice` (`onDelete: Cascade`); `1:1` opcional com `ContractInstallment` |
| **`CompanyExpense`** | `company_expenses` | `id` (UUID PK), `name`, `category` (`INFRASTRUCTURE` \| `SAAS_TOOLS` \| `MARKETING_ADS` \| `LEGAL_TAXES` \| `OPERATIONAL` \| `OTHER`), `frequency` (`RECURRENT_MONTHLY` \| `RECURRENT_ANNUAL` \| `SPORADIC`), `currency` (`BRL` \| `USD`), `estimatedAmount`, `actualAmountPaid`, `exchangeRateUsed`, `dueDate`, `paymentDate`, `isPaid`, `receiptUrl`, `notes` | Tabela independente (fluxo de caixa interno da MindSite) |
| **`AuditLog`** | `audit_logs` | `id` (UUID PK), `action`, `ipAddress`, `userAgent`, `details` (`Json`), `userId` (FK), `createdAt` (índices em `userId` e `action`) | `N:1` com `User` (`onDelete: Cascade`) |

---

### 6.2. Lista Completa de Server Actions (`"use server"`)

| Arquivo Fonte | Funções Exportadas (`"use server"`) |
| :--- | :--- |
| `app/actions/auth.ts` | `signInWithEmail`, `signOut` |
| `app/actions/contact.ts` | `sendContactLead` (espelhado em `src/_actions/contact.ts`) |
| `app/actions/portal.ts` | `getClientDashboardData`, `completeFirstLoginPasswordChangeAction`, `clientSelfIssueInvoiceAction`, `getClientProfileData`, `updateClientProfileAction`, `logPasswordChangeAuditAction`, `createClientTicketAction`, `addClientTicketCommentAction`, `getAttachmentSignedUrlAction`, `approveTicketResolutionAction` |
| `app/actions/tickets.ts` | `createTicketAction`, `approveTicketAction`, `reopenTicketAction`, `setTicketAwaitingClientAction`, `getAttachmentSignedUrlAction` (espelhado parcialmente em `src/_actions/tickets.ts`) |
| `app/actions/admin.ts` | `getAdminDashboardData`, `createExpenseAction`, `settleExpenseAction`, `reclassifyTicketAction`, `updateTicketStatusAction`, `createClientOnboardingAction`, `issueImmediateInvoiceAction`, `addTicketCommentAction`, `createTicketForClientAction`, `uploadExpenseReceiptAction`, `getAttachmentSignedUrlAction` |
| `app/actions/adminClients.ts` | `getClientsListAction`, `getClientByIdAction`, `createClientWithProjectsAction`, `updateClientAction`, `settleInstallmentManuallyAction`, `settleInvoiceManuallyAction`, `resendInvoiceEmailAction`, `addProjectToClientAction`, `addInstallmentToContractAction`, `resetClientPasswordAction`, `updateProjectAction`, `updateContractStatusAction`, `updateInstallmentDueDateAction`, `updateInvoiceDueDateAction`, `updateSustainabilityStartDateAction` |
| `app/actions/expenses.ts` | `getExpenseReceiptSignedUrlAction`, `attachExpenseReceiptAction`, `settleExpenseWithReceiptAction`, `updateExpenseAction` (espelhado em `src/_actions/expenses.ts`) |
| `app/actions/finance.ts` | `getAdminFinancialOverview`, `calculateRevenueAnalytics`, `getRealizedRevenueAnalytics` (espelhado parcialmente em `src/_actions/finance.ts`) |

---

### 6.3. Buckets de Storage (Supabase Storage) & Políticas de Segurança

1. **`ticket-attachments` (Bucket Privado):**
   - Armazena anexos de chamados enviados por clientes (`tickets/{ticketId}/{timestamp}_{fileName}`) e evidências de homologação enviadas pelo Admin (`tickets/{ticketId}/admin_{timestamp}_{fileName}`).
   - Leitura protegida via Server Action `getAttachmentSignedUrlAction` (`app/actions/tickets.ts` e `app/actions/portal.ts`), que valida no Prisma se o usuário autenticado é dono do ticket (`ticket.userId === user.id`) ou possui role `ADMIN` antes de gerar a Signed URL de `3600` segundos via `supabaseAdmin`.
2. **`expense-receipts` (Bucket Privado):**
   - Armazena comprovantes de pagamento de despesas operacionais da MindSite (`receipts/{expenseId}_{timestamp}.{ext}`).
   - Acesso estritamente administrativo via `supabaseAdmin` (`app/actions/expenses.ts` $\rightarrow$ `getExpenseReceiptSignedUrlAction`, Signed URL de `3600` segundos).
3. **`avatars` (Bucket Público):**
   - Usado em `app/portal/perfil/PortalProfileView.tsx` (linhas 64–73) para upload de foto de perfil do cliente (`{userId}/avatar-{timestamp}.{ext}`) via cliente browser do Supabase e leitura por `getPublicUrl()`.

---

## 7. Integrações Externas, Pagamentos, E-mails & Tracking

### 7.1. Pagamentos — InfinitePay (`lib/payment/infinitepay.ts`)

- **Geração de Link de Checkout (`createInfinitePayCheckoutLink`):**
  - Endpoint: `POST https://api.infinitepay.io/invoices/public/checkout/links`
  - Payload enviado: `handle` (`process.env.INFINITEPAY_HANDLE || process.env.NEXT_PUBLIC_INFINITEPAY_HANDLE || "mindsite"`, sem `$`), `order_nsu` (`invoiceNumber`, ex: `INV-123456`), `items` (preços em centavos), `customer` (`name`, `email`, `phone_number`), `redirect_url` (`https://www.mindsite.com.br/portal/dashboard?payment=success&order_nsu=...`) e `webhook_url` (`https://www.mindsite.com.br/api/webhooks/infinitepay`).
- **Verificação Oficial Anti-Fraude (`verifyInfinitePayPayment`):**
  - Endpoint: `POST https://api.infinitepay.io/invoices/public/checkout/payment_check`
  - Payload: `{ handle, order_nsu, transaction_nsu, slug }`.
  - Exigido tanto no Webhook (`/api/webhooks/infinitepay`) quanto na reconciliação síncrona de retorno (`app/portal/dashboard/page.tsx`) antes de dar baixa em qualquer fatura.

---

### 7.2. E-mails Transacionais (Resend) & Assinatura Digital (Autentique)

- **Wrapper Seguro do Resend (`lib/resend.ts`):**
  - Exporta `RESEND_FROM = process.env.CONTACT_EMAIL_FROM || "MindSite <no-reply@mindsite.com.br>"` e a função `sendTransactionalEmail()`, que inspeciona explicitamente `{ data, error }` retornados por `resend.emails.send()` e loga falhas de domínio/SPF/DKIM.
- **Catálogo de Templates HTML (`lib/mail/*` e `src/lib/mail/*`):**
  1. `leadTemplate.ts` (`renderLeadEmailHtml`): Notificação interna de novo lead capturado no formulário de contato.
  2. `welcomeTemplate.ts` (`renderWelcomeEmailHtml`): Boas-vindas ao novo cliente com credenciais de acesso a `https://www.mindsite.com.br/portal/dashboard`.
  3. `invoiceTemplate.ts` (`renderInvoiceEmailHtml`): Fatura oficial emitida (`#INV-XXXXXX`) com itens discriminados, código Pix Copia e Cola e botão de Checkout InfinitePay.
  4. `invoiceReminderTemplate.ts` (`renderInvoiceReminderEmailHtml`): Régua automatizada de cobrança com 5 estágios (`ABANDONED_3H`, `BEFORE_DUE` D-5, `DUE_TODAY` D0, `OVERDUE` D+1 e `CRITICAL_OVERDUE` D+3).
  5. `adminInvoiceOverdueTemplate.ts` (`renderAdminInvoiceOverdueHtml`): Alerta interno ao administrador em D+3 com botão direto para acionar o cliente no WhatsApp.
  6. `newProjectTemplate.ts` (`renderNewProjectEmailHtml`): Notificação de novo projeto e plano de sustentação vinculados à conta do cliente.
  7. `ticketCreatedTemplate.ts` (`renderTicketCreatedClientHtml`): Confirmação de abertura de chamado técnico com prazo de SLA para o cliente.
  8. `ticketNotificationTemplate.ts` (`renderTicketAdminNotificationHtml`): Alerta para a engenharia quando um cliente abre ou reabre um chamado.
  9. `contractSignatureTemplate.ts` (`renderContractSignatureEmailHtml`): Notificação automática `"ASSINATURA DIGITAL PENDENTE"` com link direto para assinatura no Autentique.
- **Integração Autentique (`lib/integrations/autentique.ts`):**
  - Consulta a API GraphQL `https://api.autentique.com.br/v2/graphql` com `Authorization: Bearer ${process.env.AUTENTIQUE_API_TOKEN}`, retornando status de assinatura (`signed`), `signUrl` (`short_link` do signatário pendente) e `downloadUrl` do PDF assinado.

---

### 7.3. Analytics & Tráfego Pago

- **Configurado atualmente no código:**
  - **Vercel Web Analytics:** `<Analytics />` de `@vercel/analytics/next` renderizado globalmente no `app/layout.tsx` (linha 82).
- **Ausentes (Não configurados no código atual):**
  - Não há scripts ou componentes de **Google Analytics 4 (GA4)**, **Google Tag Manager (GTM)** ou **Meta Pixel (Facebook Ads)** instalados no `app/layout.tsx` ou em variáveis `NEXT_PUBLIC_GA_*` / `NEXT_PUBLIC_GTM_*`.

---

## 8. Design System, Tipografia, Cores & Assets (`public/`)

### 8.1. Variáveis CSS, Paleta de Cores, Fontes e Breakpoints

Os estilos globais são carregados em `app/layout.tsx` via `import "@/styles/template.css"`, que importa em ordem:
1. `public/css/loader.css`
2. `public/css/plugins.css` (Bootstrap 5 Grid + Swiper CSS + Phosphor Icons Font)
3. `public/css/main.css` (23.883 linhas — Design System completo do template)
4. `styles/menu-open.css`

#### Tipografia (`app/layout.tsx` + `public/css/main.css`)
- **Fonte Primária (`--_font-default` / `--font-default`):** `"Manrope", sans-serif` (carregada via `next/font/google`).
- **Fonte de Destaque / Monospace (`--_font-accent` / `--font-accent`):** `"JetBrains Mono", sans-serif` (carregada via `next/font/google`, usada em tags, badges, números de fatura `#INV-XXXXXX`, valores financeiros e botões técnicos).
- **Base tipográfica:** `html { font-size: 62.5%; }` (`1rem = 10px`), `--_size: 1.6rem` (`16px`).

#### Paleta de Cores (`:root` em `public/css/main.css`, linhas 104–180)
Alternada dinamicamente pelo atributo `color-scheme="light" | "dark"` na tag `<html>`:

| Token CSS | Modo Claro (`light`) | Modo Escuro (`dark`) | Uso Principal |
| :--- | :--- | :--- | :--- |
| `--base` | `#eeeae8` | `#0f0f0f` | Cor de fundo principal da página |
| `--base-tint` | `#f9f7f7` | `#171719` | Fundo de cards, modais e containers secundários |
| `--base-bright` | `#ffffff` | `#000000` | Contraste máximo de superfície |
| `--accent` | `#002bba` | `#002bba` | **Azul Royal MindSite** (CTAs, links ativos, destaques, barras de gráfico) |
| `--highlight` | `#819ffe` | `#002bba` | Brilhos SVG, gradientes e realces |
| `--t-bright` | `#121212` | `#ffffff` | Títulos e textos principais |
| `--t-medium` | `#575960` | `#8e93a1` | Subtítulos e parágrafos de apoio |
| `--t-muted` | `#7d7f89` | `#36363c` | Labels secundários e metadados |
| `--st-muted` | `#b7b2b1` | `#1f2124` | Bordas sutis |
| `--st-medium` | `#949291` | `#313336` | Bordas estruturais `1px solid` de cards, tabelas e inputs |
| `--st-bright` | `#0f0f0f` | `#ffffff` | Bordas em foco / hover |

#### Breakpoints Principais
- `576px` (`sm`), `768px` (`md`), `992px` (`lg`), `1024px` (breakpoint de transição mobile/desktop do menu GSAP e cursor), `1200px` (`xl`), `1400px` (`xxl`), `1600px` (telas widescreen).

---

### 8.2. Mapa das Pastas dentro de `public/`

- `public/css/`: `loader.css`, `plugins.css`, `main.css` (e versões `.min.css`).
- `public/fonts/Phosphor/`: Fontes de ícones `Phosphor`, `Phosphor-Bold`, `Phosphor-Duotone`, `Phosphor-Fill`, `Phosphor-Light`, `Phosphor-Thin` (`.woff2`, `.woff`, `.ttf`, `.svg`).
- `public/img/`:
  - Raiz `public/img/`: Logos institucionais (`logo-email.png`, `logo-infinity.png`, `logo-marca_W.png`, `logo.webp`, `logo_100x100.png`, `logo_50x50.png`, `logo_BG_black.jpg`) e imagens `loa_01.webp`..`loa_07.webp`.
  - `public/img/favicon/`: `logo_filled.webp` (favicon oficial configurado no `app/layout.tsx`) e `manifest.webmanifest`.
  - `public/img/cursor-trail-transparent/`: `01_trail.webp` a `09_trail.webp` (**usadas no rastro do mouse do Hero da Home Page**).
  - `public/img/cursor-trail/` e `public/img/demo/trail/`: Imagens de rastro de mouse de demos secundárias.
  - `public/img/demo/`:
    - `01_comp-img.webp` e `02_comp-img.webp`: **Nuvens 3D da seção Engenharia Modular**.
    - `clouds-01.webp`, `clouds-02.webp`, `clouds-03.webp`: **Nuvens 3D do `Footer1`**.
    - `planet-01.webp`, `planet-02.webp`: **Planetas 3D do `Footer1`**.
    - `01_resp-img.webp`: Smartphones da seção `ResponsivePromo`.
    - `01_pages-img.webp`, `02_pages-img.webp`: Imagens da pilha `ContentPagesStack`.
    - `01_fea-img.webp` a `04_fea-img.webp`: Cards da seção `FeaturesCards`.
    - `public/img/demo/screens/`: Capas dos templates na `DemoGrid` (`01.webp`..`10.webp`, versões dark `01-d.webp`..`10-d.webp`, `auravita.webp`, `cosmic1.webp`, `dottoressa.webp`, `nightfolio.webp`, `web-clinic.webp` e vídeos `capa_4.mp4/.webm`, `capa_8.mp4/.webm`).
    - `public/img/demo/inner/`: Previews do carrossel `InnerPagesSlider` (`01_about-me.webp` a `08_404.webp`).
    - `public/img/demo/components/`: `cmp-01.webp` a `cmp-16.webp` (marquees da seção `Components`).
  - `public/img/avatars/`, `public/img/backgrounds/`, `public/img/blog/`, `public/img/brands/`, `public/img/clients/`, `public/img/cta/`, `public/img/dividers/`, `public/img/gifs/`, `public/img/hero/`, `public/img/icons/`, `public/img/illustrations/`, `public/img/services/`, `public/img/tech/`, `public/img/works/`: Assets das páginas internas e demos.
- `public/video/`:
  - `900x1280_menu.mp4`, `900x1280_menu.webm`, `900x1280_menu.webp` (**vídeo vertical do Menu Fullscreen aberto**).
  - Vídeos de background/hero das páginas de demonstração (`1280x720_hero-*.mp4/.webm`, `1920x660_cta.mp4/.webm`, etc.).

---

## 9. Variáveis de Ambiente & Pontos Críticos (Riscos de Refatoração)

### 9.1. Lista Completa de Variáveis de Ambiente Referenciadas (`process.env.*`)

*(Nomes extraídos via varredura estática do código-fonte — nenhum valor secreto incluído)*:

1. `DATABASE_URL` — String de conexão PostgreSQL via Supavisor Transaction Pooler (porta `6543`, `?pgbouncer=true`).
2. `DIRECT_URL` — String de conexão direta PostgreSQL (porta `5432`, usada pelo Prisma CLI/migrations).
3. `NEXT_PUBLIC_SUPABASE_URL` — URL pública do projeto Supabase.
4. `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Chave anônima pública (`anon`) do Supabase.
5. `SUPABASE_SERVICE_ROLE_KEY` — Chave privada administrativa (`service_role`) do Supabase (usada em `lib/supabase/admin.ts` para bypass de RLS em Storage privado e criação de usuários).
6. `RESEND_API_KEY` — Chave de API do Resend para envio de e-mails transacionais.
7. `CONTACT_EMAIL_FROM` — Remetente padrão dos e-mails transacionais (fallback: `"MindSite <no-reply@mindsite.com.br>"`).
8. `BILLING_EMAIL_FROM` — Remetente de e-mails de cobrança/faturamento quando especificado.
9. `CONTACT_RECIPIENT_EMAIL` — Destinatário interno dos leads do formulário de contato (fallback: `"contato@mindsite.com.br"`).
10. `CONTACT_EMAIL_TO` — Variável documentada no `.env.example` / `docs/ONBOARDING_BACKEND.md`.
11. `INFINITEPAY_HANDLE` — Handle da conta InfinitePay no servidor (fallback: `"mindsite"`).
12. `NEXT_PUBLIC_INFINITEPAY_HANDLE` — Fallback público para o handle da InfinitePay.
13. `INFINITEPAY_API_KEY` — Chave/token opcional referenciado na integração InfinitePay.
14. `INFINITEPAY_WEBHOOK_SECRET` — Referenciada em docs/histórico (o webhook atual valida via `payment_check` oficial).
15. `AUTENTIQUE_API_TOKEN` — Token Bearer para consultas GraphQL v2 na API do Autentique (`lib/integrations/autentique.ts`).
16. `CRON_SECRET` — Segredo verificado no header `Authorization: Bearer ${CRON_SECRET}` nas rotas `/api/cron/invoices-lifecycle`, `/api/cron/tickets-autoclose` e `/api/cron/billing`.
17. `NEXT_PUBLIC_APP_URL` — URL base canônica da aplicação (lida por `getAppBaseUrl()` em `lib/utils.ts`, normalizada para `https://www.mindsite.com.br`).
18. `NEXT_PUBLIC_SITE_URL` — Fallback de URL pública da aplicação em `getAppBaseUrl()`.
19. `MINDSITE_WHATSAPP` — Número de WhatsApp oficial da MindSite usado nos templates de e-mail e alertas financeiros.
20. `NEXT_PUBLIC_MINDSITE_WHATSAPP` — Variável pública de fallback para o número de WhatsApp da MindSite.
21. `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` — Variável legada documentada em `docs/ONBOARDING_BACKEND.md` (não mais usada no código ativo).
22. `NODE_ENV` — Ambiente de execução do Node.js (`development`, `production`, `test`).

---

### 9.2. Alertas Críticos de Acoplamento e Riscos de Refatoração

Qualquer refatoração na Vitrine (Home, Menu, Footer ou CSS) deve respeitar rigorosamente os seguintes acoplamentos identificados no código:

1. **`RootLayout` Global Compartilhado entre Vitrine, Portal, Admin e Preview (`app/layout.tsx`):**
   - `Header1`, `MenuRuntimeShell` (`Nav` + `NavTrigger`), `TemplateRuntimeProvider` (Lenis + GSAP `ScrollTrigger.scrollerProxy` + `CustomCursor` + `BlurScrollRoot`) estão no **`app/layout.tsx` raiz** e, portanto, são montados em **todas** as rotas, inclusive `/login`, `/portal/dashboard`, `/admin/dashboard` e `/preview/[slug]`.
   - Os layouts `app/portal/layout.tsx` e `app/admin/layout.tsx` importam e renderizam **`Footer1`** (`components/footers/Footer1.tsx`). Se `Footer1` for alterado ou removido, o rodapé da Área Logada do Cliente e do Painel Admin também será alterado.
2. **Acoplamento Estrito de Contagem de Refs no Menu GSAP (`components/headers/Nav.tsx` $\leftrightarrow$ `hooks/useMxdMenuGsap.ts`):**
   - Em `hooks/useMxdMenuGsap.ts` (linhas 14–20 e 88–98), existem constantes rígidas que validam o número exato de elementos DOM conectados por `ref`:
     ```ts
     const N_HEADER = 3;
     const N_MAIN_SPANS = 10;
     const N_CONTACT = 8;
     const N_FOOTER = 4;
     const N_DIVIDERS = 6;
     const N_ARROWS = 4;
     const N_ROWS = 5;
     ```
   - **RISCO ALTO:** Se você remover ou adicionar um item principal no `Nav.tsx` (ou remover um dos 8 links de contato/stack da coluna direita do menu, ou um dos 4 textos do rodapé do menu) sem atualizar `N_HEADER`, `N_MAIN_SPANS`, `N_CONTACT`, `N_FOOTER`, `N_DIVIDERS`, `N_ARROWS`, `N_ROWS` em `hooks/useMxdMenuGsap.ts`, a função `collectElements()` retornará `null` e **o menu hamburger deixará completamente de abrir**.
3. **Regras Globais Agressivas em `public/css/main.css` Afetando Formulários e Tabelas:**
   - `public/css/main.css` (linha 5555) define `form { position: relative; width: 100%; }`. Qualquer `<form>` inline (como botões de logout `<form action={signOut}>`) expande para `100%` de largura se não tiver `style={{ width: "auto" }}`.
   - `public/css/main.css` aplica `transform: translateY(100%)` com prefixos `-webkit-` na classe `.line` gerada pelo GSAP `SplitText`. Em `styles/template.css` existem overrides específicos (`.mxd-stack-services`, `.mxd-demo-stack`) para evitar dessincronização entre GSAP e CSS.
4. **Duplicidade de Catálogo de Templates (`components/preview/DemoGrid.tsx` vs `data/templates.ts`):**
   - Os cards exibidos na Home estão hardcoded em `PORTFOLIO_CATEGORIES` dentro de `components/preview/DemoGrid.tsx`, mas ao clicar em um card (`/preview/[slug]`), a página `app/preview/[slug]/page.tsx` busca o `slug` em `data/templates.ts`.
   - **RISCO:** Se um `slug` for alterado ou adicionado em `DemoGrid.tsx` sem existir com o mesmo `slug` exato em `data/templates.ts`, clicar no card na Home resultará em **Página 404**.
5. **Isolamento via CSS no Sandbox `/preview/[slug]` (`app/preview/[slug]/page.tsx`):**
   - `/preview/[slug]` oculta o Header, Menu e Cursor globais através dos seletores `.mxd-header, .mxd-menu, .mxd-menu__contain, .mxd-cursor, #mxd-cursor, .mxd-page-transition { display: none !important; }`. Se as classes CSS de `Header1`, `Nav` ou `CustomCursor` forem renomeadas, eles vazarão por cima da barra de topo e do iframe do preview dos templates.
6. **Diretório Espelho `src/` e Path Alias `@/*` (`tsconfig.json`):**
   - Como `tsconfig.json` mapeia `"@/*": ["./*", "./src/*"]`, existem arquivos espelhados entre `lib/` e `src/lib/` (bem como `components/admin/` e `src/components/admin/`). Ao editar utilitários compartilhados (`lib/utils.ts`, `lib/mail/*`, `components/admin/IssueInvoiceModal.tsx`), mantenha ambos sincronizados ou importe explicitamente o caminho desejado.
7. **Domínio Canônico `https://www.mindsite.com.br` para Webhooks POST:**
   - O domínio na Vercel redireciona `https://mindsite.com.br` para `https://www.mindsite.com.br` com HTTP `308 Permanent Redirect`. Webhooks `POST` (como o da InfinitePay em `/api/webhooks/infinitepay`) devem sempre apontar para `https://www.mindsite.com.br` (garantido pelo helper `getAppBaseUrl()` em `lib/utils.ts`).
