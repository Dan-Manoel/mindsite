# Diagnóstico Forense — Área Logada, Motor Financeiro, Mensageria, Webhooks e Chamados

**Projeto:** `site-mindsite` (Next.js `^16.4.3` App Router, React `19.2.4`, Prisma `6.4.1`, `@supabase/ssr` / `@supabase/supabase-js`, `resend` `^6.32.0`, InfinitePay Checkout Links)  
**Natureza do documento:** Auditoria forense read-only baseada integralmente no estado atual dos arquivos do repositório. Nenhum arquivo funcional foi alterado.

---

## 1. Mapa de Rotas, Middlewares e Configuração Vercel

### 1.1. Configuração Vercel (`vercel.json`)

> **Observação:** `vercel.json` define apenas a chave `crons`. Não há bloco `headers` configurado no arquivo.

```json
{
  "crons": [
    {
      "path": "/api/cron/invoices-lifecycle",
      "schedule": "0 11 * * *"
    },
    {
      "path": "/api/cron/tickets-autoclose",
      "schedule": "0 * * * *"
    }
  ]
}
```

- **`/api/cron/invoices-lifecycle`:** Executa diariamente às `11:00 UTC` (`08:00 BRT`, horário de Brasília).
- **`/api/cron/tickets-autoclose`:** Executa de hora em hora no minuto `0` (`0 * * * *`).
- **Rota cron órfã:** Existe também `app/api/cron/billing/route.ts`, mas ela **não** está registrada no array `crons` de `vercel.json`.

### 1.2. Middleware (`middleware.ts` na raiz e duplicata `app/middleware.ts`)

O Next.js utiliza o arquivo **`middleware.ts`** na raiz do projeto. Existe também um arquivo obsoleto em **`app/middleware.ts`** (ignorado pelo runtime do Next.js, pois o projeto não usa `src/` como raiz e `middleware.ts` está na raiz).

#### Análise de interceptação de `/api/webhooks/*` e `/api/cron/*`
- No arquivo ativo **`middleware.ts`** (linhas 7–13): há **bypass explícito e irrestrito** (`return NextResponse.next()`) para qualquer requisição cujo `pathname` comece com `/api/webhooks` ou `/api/cron`, **antes** de instanciar o cliente Supabase ou consultar `supabase.auth.getUser()`. Portanto, `/api/webhooks/infinitepay` e `/api/cron/*` **não** são bloqueados nem redirecionados pelo middleware.
- No arquivo legado **`app/middleware.ts`**: esse bypass não existe; porém, ele não bloqueia `/api/*` porque apenas `/portal` e `/admin` disparam redirect para `/login`, mas ainda executaria `supabase.auth.getUser()` em toda rota se estivesse ativo.

#### Conteúdo completo e literal de `middleware.ts` (ativo)

```ts
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. Bypass irrestrito para Webhooks e Cron jobs
  if (
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/api/cron")
  ) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. Bloqueio de rotas protegidas
  if (!user && (pathname.startsWith("/portal") || pathname.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // 3. Controle de acesso por Role
  if (user && pathname.startsWith("/admin")) {
    const role = user.app_metadata?.role || user.user_metadata?.role;
    if (role !== "ADMIN") {
      const url = request.nextUrl.clone();
      url.pathname = "/portal/dashboard";
      return NextResponse.redirect(url);
    }
  }

  // 4. Redirecionamento da tela de login para usuários autenticados
  if (user && pathname === "/login") {
    const role = user.app_metadata?.role || user.user_metadata?.role;
    const url = request.nextUrl.clone();
    url.pathname = role === "ADMIN" ? "/admin/dashboard" : "/portal/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm)$).*)",
  ],
};
```

#### Conteúdo completo e literal de `app/middleware.ts` (duplicata legada)

```ts
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // 1. Bloqueio de rotas privadas se deslogado
  if (!user && (pathname.startsWith("/portal") || pathname.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // 2. Isolamento de área administrativa
  if (user && pathname.startsWith("/admin")) {
    const role = user.app_metadata?.role || user.user_metadata?.role;
    if (role !== "ADMIN") {
      const url = request.nextUrl.clone();
      url.pathname = "/portal/dashboard";
      return NextResponse.redirect(url);
    }
  }

  // 3. Redirecionar usuário logado se tentar acessar a tela de login
  if (user && pathname === "/login") {
    const role = user.app_metadata?.role || user.user_metadata?.role;
    const url = request.nextUrl.clone();
    url.pathname = role === "ADMIN" ? "/admin/dashboard" : "/portal/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

### 1.3. Relação Completa de Rotas (`app/api/**`, `app/portal/**` e `app/admin/**`)

#### Rotas de API (`app/api/**`)
| Rota HTTP | Arquivo | Métodos | Finalidade |
| :--- | :--- | :--- | :--- |
| `/api/contact` | `app/api/contact/route.ts` | `POST` | Captura de lead do site com validação Zod, honeypot e envio via Resend |
| `/api/cron/invoices-lifecycle` | `app/api/cron/invoices-lifecycle/route.ts` | `GET` | Cron diário (11:00 UTC) de régua de cobrança (`ABANDONED_3H`, `UPCOMING_5D`, `DUE_TODAY`, `OVERDUE_1D`, `OVERDUE_3D`) |
| `/api/cron/billing` | `app/api/cron/billing/route.ts` | `GET` | Cron legado de cobrança (não agendado em `vercel.json`) |
| `/api/cron/tickets-autoclose` | `app/api/cron/tickets-autoclose/route.ts` | `GET` | Cron horário (`0 * * * *`) que fecha chamados em `WAITING_CLIENT` há >= 72h |
| `/api/dev/mail-preview` | `app/api/dev/mail-preview/route.ts` | `GET` | Visualizador HTML dos templates de e-mail (bloqueado fora de `development`, salvo `?key=CRON_SECRET`) |
| `/api/webhooks/infinitepay` | `app/api/webhooks/infinitepay/route.ts` | `POST` | Webhook de confirmação de pagamento da InfinitePay e disparo de recibo |

#### Rotas do Portal do Cliente (`app/portal/**` e espelho `src/app/portal/**`)
| Rota | Arquivo(s) | Tipo / Comportamento |
| :--- | :--- | :--- |
| `/portal` | — | **Inexistente** (`app/portal/page.tsx` não existe; há apenas `layout.tsx` e `loading.tsx`, logo `/portal` retorna 404 apesar de múltiplos links de e-mail apontarem para `https://mindsite.com.br/portal`) |
| `/portal/dashboard` | `app/portal/dashboard/page.tsx`, `PortalDashboardView.tsx`, `FirstLoginPasswordModal.tsx`, `loading.tsx` (e componente não referenciado `ClientPortalView.tsx`) | Server Component com reconciliação `?payment=success` + dashboard do cliente |
| `/portal/chamados` | `app/portal/chamados/page.tsx` | Server Component que executa `redirect("/portal/dashboard")` |
| `/portal/perfil` | `app/portal/perfil/page.tsx`, `PortalProfileView.tsx` (e re-export obsoleto em `src/app/portal/perfil/page.tsx`) | Perfil do cliente, upload de avatar no bucket `avatars` e alteração de senha |

#### Rotas Administrativas (`app/admin/**`)
| Rota | Arquivo(s) | Tipo / Comportamento |
| :--- | :--- | :--- |
| `/admin` | — | **Inexistente** (`app/admin/page.tsx` não existe; há apenas `layout.tsx` e `loading.tsx`, logo `/admin` retorna 404 apesar de links de alerta e `revalidatePath("/admin")` apontarem para `/admin`) |
| `/admin/dashboard` | `app/admin/dashboard/page.tsx`, `AdminDashboardView.tsx`, `loading.tsx` | Painel executivo (MRR, projeções, receitas realizadas, despesas, chamados, clientes) |
| `/admin/chamados` | `app/admin/chamados/page.tsx` | Server Component que executa `redirect("/admin/dashboard")` |
| `/admin/clients` | `app/admin/clients/page.tsx` | Carteira de clientes com filtro |
| `/admin/clients/new` | `app/admin/clients/new/page.tsx` | Cadastro de novo cliente + projetos + contratos + envio de boas-vindas |
| `/admin/clients/[id]/edit` | `app/admin/clients/[id]/edit/page.tsx` | Edição de cliente, contratos, parcelas, faturas avulsas e redefinição de senha |

---

## 2. Arquitetura do Banco de Dados & Conexão (Prisma + Supabase)

### 2.1. Schema Integral (`prisma/schema.prisma`)

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ----------------------------------------------------
// ENUMS DE ACESSO & SUPORTE
// ----------------------------------------------------
enum UserRole {
  ADMIN
  CLIENT
}

enum TicketCategory {
  BASIC        // Troca de texto, imagem, criação de e-mail corporativo (SLA: 24h)
  INTERMEDIATE // Ajustes de layout, cores, ordem de seções, carrossel (SLA: 72h)
  ADVANCED     // Novas rotas, refatoração de blocos, integrações (SLA: 168h / 7 dias)
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  WAITING_CLIENT
  RESOLVED
  CANCELLED
}

// ----------------------------------------------------
// ENUMS FINANCEIROS & CONTRATOS
// ----------------------------------------------------
enum ContractType {
  SUSTAINABILITY // Planos Mensais: Essential (100), Development (300), Advanced (700)
  PROJECT_DEV    // Setup / Implantação (Templates, Personalizado, SaaS)
  HYBRID         // Contrato consolidado (Setup + Sustentação)
}

enum ContractStatus {
  ACTIVE
  COMPLETED
  SUSPENDED
  CANCELLED
}

enum InstallmentStatus {
  SCHEDULED // Parcela futura acordada (ex: milestone 30, 60, 90, 120 dias)
  BILLED    // Parcela faturada dentro de uma fatura mensal
  PAID      // Paga
  CANCELLED
}

enum InvoiceStatus {
  DRAFT
  PENDING   // Fatura emitida aguardando liquidação
  PAID      // Baixa confirmada
  OVERDUE   // Em atraso
  CANCELLED
}

enum PaymentMethod {
  PIX
  BOLETO
  CREDIT_CARD
  MANUAL_TRANSFER
}

// ----------------------------------------------------
// ENUMS DO FLUXO DE CAIXA DA MINDSITE (PAINEL DO DONO)
// ----------------------------------------------------
enum ExpenseCategory {
  INFRASTRUCTURE // Vercel Pro, Supabase Pro, Domínios Registro.br, HostGator
  SAAS_TOOLS     // Resend, Autentique, GitHub, Figma, Adobe
  MARKETING_ADS  // Meta Ads, Google Ads
  LEGAL_TAXES    // Simples Nacional / DAS, Contador, Alvará
  OPERATIONAL    // Equipamentos, Escritório
  OTHER
}

enum ExpenseFrequency {
  RECURRENT_MONTHLY
  RECURRENT_ANNUAL
  SPORADIC
}

enum Currency {
  BRL
  USD
}

// ----------------------------------------------------
// USUÁRIOS E PROJETOS
// ----------------------------------------------------
model User {
  id              String      @id @default(uuid())
  email           String      @unique // E-mail principal (utilizado para login)
  secondaryEmail  String?     // E-mail pessoal / backup
  fullName        String?
  companyName     String?
  phone           String?
  document        String?     // CPF ou CNPJ
  address         String?     // Endereço completo
  avatarUrl       String?
  autentiqueDocId String?
  role            UserRole    @default(CLIENT)
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  projects        Project[]
  tickets         Ticket[]
  contracts       Contract[]
  invoices        Invoice[]
  auditLogs       AuditLog[]

  @@map("users")
}
model Project {
  id              String      @id @default(uuid())
  name            String      // Ex: "Clínica Camila Dias", "Instituto Kokopelli"
  slug            String      @unique
  domain          String?
  stagingUrl      String?
  description     String?
  isActive        Boolean     @default(true)
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  userId          String
  user            User        @relation(fields: [userId], references: [id], onDelete: Cascade)

  tickets         Ticket[]
  contracts       Contract[]

  @@map("projects")
}

// ----------------------------------------------------
// CHAMADOS, TICKETS E SLA
// ----------------------------------------------------
model Ticket {
  id              String          @id @default(uuid())
  ticketNumber    Int             @default(autoincrement())
  title           String
  description     String          @db.Text
  category        TicketCategory  @default(BASIC)
  status          TicketStatus    @default(OPEN)
  
  slaHours        Int             @default(24) // 24, 72 ou 168
  slaDueAt        DateTime
  resolvedAt      DateTime?
  slaPausedAt     DateTime?
  slaTotalPausedSeconds Int         @default(0)
  reopenReason    String?         @db.Text

  userId          String
  user            User            @relation(fields: [userId], references: [id], onDelete: Cascade)

  projectId       String
  project         Project         @relation(fields: [projectId], references: [id], onDelete: Cascade)

  attachments     TicketAttachment[]
  comments        TicketComment[]
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  @@map("tickets")
}

model TicketAttachment {
  id          String   @id @default(uuid())
  fileName    String
  fileUrl     String
  fileSize    Int?     // bytes
  mimeType    String?
  createdAt   DateTime @default(now())

  ticketId    String
  ticket      Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)

  @@map("ticket_attachments")
}

model TicketComment {
  id          String   @id @default(uuid())
  message     String   @db.Text
  authorName  String
  isAdmin     Boolean  @default(false)
  attachments String[] @default([])
  createdAt   DateTime @default(now())
  ticketId    String
  ticket      Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)

  @@map("ticket_comments")
}

// ----------------------------------------------------
// MOTOR FINANCEIRO: CONTRATOS, PARCELAS & FATURAS
// ----------------------------------------------------
model Contract {
  id                  String            @id @default(uuid())
  contractNumber      String?
  title               String            // Ex: "Implantação Vitrine + Sustentação Development"
  contractType        ContractType      @default(HYBRID)
  status              ContractStatus    @default(ACTIVE)
  
  totalAmount         Decimal           @db.Decimal(12, 2)
  paidAmount          Decimal           @default(0.00) @db.Decimal(12, 2)
  
  startDate           DateTime          @default(now())
  endDate             DateTime?
  autentiqueDocId     String?           // ID do documento assinado no Autentique
  notes               String?           @db.Text

  userId              String
  user                User              @relation(fields: [userId], references: [id], onDelete: Cascade)

  projectId           String
  project             Project           @relation(fields: [projectId], references: [id], onDelete: Cascade)

  installments        ContractInstallment[]
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt

  @@map("contracts")
}

model ContractInstallment {
  id                String            @id @default(uuid())
  installmentNumber Int
  amount            Decimal           @db.Decimal(12, 2)
  scheduledDate     DateTime          // Data programada da parcela irregular
  status            InstallmentStatus @default(SCHEDULED)
  description       String?           // Ex: "Entrada Implantação", "Milestone 90 dias"

  contractId        String
  contract          Contract          @relation(fields: [contractId], references: [id], onDelete: Cascade)

  invoiceItemId     String?           @unique
  invoiceItem       InvoiceItem?      @relation(fields: [invoiceItemId], references: [id], onDelete: SetNull)

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@map("contract_installments")
}

model Invoice {
  id                String         @id @default(uuid())
  invoiceNumber     String         @unique // order_nsu enviado para a InfinitePay
  dueDate           DateTime
  totalAmount       Decimal        @db.Decimal(12, 2)
  status            InvoiceStatus  @default(PENDING)
  paymentMethod     PaymentMethod?
  
  // Metadados InfinitePay
  gatewayPaymentId  String?        @unique // transaction_nsu ou slug retornado
  gatewayInvoiceUrl String?        // URL de checkout gerada pela InfinitePay
  receiptUrl        String?        // Link do comprovante retornado pelo webhook
  pixQrCode         String?        @db.Text
  pixCopyPaste      String?        @db.Text
  paidAt            DateTime?

  // Flags da Régua de Cobrança (Para evitar spam)
  reminder5DaysSent      Boolean        @default(false)
  dueDaySent             Boolean        @default(false)
  overdue1DaySent        Boolean        @default(false)
  critical2DaysSent      Boolean        @default(false)

  // Auditoria e rastreabilidade da régua automatizada
  reminderSentAt         DateTime?      // Disparo de 5 dias antes
  dueTodaySentAt         DateTime?      // Disparo do dia do vencimento
  overdueSentAt          DateTime?      // Disparo de 1 dia de atraso
  criticalOverdueSentAt  DateTime?      // Disparo de 3+ dias de atraso
  adminAlertSentAt       DateTime?      // Alerta interno enviado para contato@mindsite.com.br

  userId            String
  user              User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  items             InvoiceItem[]
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt

  @@map("invoices")
}

model InvoiceItem {
  id              String       @id @default(uuid())
  description     String       // Ex: "Sustentação Development - Mês 10/2026", "Parcela 2/4 Setup"
  amount          Decimal      @db.Decimal(12, 2)
  
  invoiceId       String
  invoice         Invoice      @relation(fields: [invoiceId], references: [id], onDelete: Cascade)

  installment     ContractInstallment?

  createdAt       DateTime     @default(now())

  @@map("invoice_items")
}

// ----------------------------------------------------
// DESPESAS DA EMPRESA (FLUXO DO DONO / COTAÇÃO USD)
// ----------------------------------------------------
model CompanyExpense {
  id                  String            @id @default(uuid())
  name                String            // Ex: "Vercel Pro", "Supabase Pro", "Registro.br"
  category            ExpenseCategory   @default(INFRASTRUCTURE)
  frequency           ExpenseFrequency  @default(RECURRENT_MONTHLY)
  currency            Currency          @default(BRL)
  
  estimatedAmount     Decimal           @db.Decimal(12, 2)
  actualAmountPaid    Decimal?          @db.Decimal(12, 2)
  exchangeRateUsed    Decimal?          @db.Decimal(8, 4) // PTAX utilizada caso USD
  
  dueDate             DateTime
  paymentDate         DateTime?
  isPaid              Boolean           @default(false)
  receiptUrl          String?
  notes               String?           @db.Text

  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt

  @@map("company_expenses")
}

// ----------------------------------------------------
// AUDITORIA LGPD & SEGURANÇA
// ----------------------------------------------------
model AuditLog {
  id        String   @id @default(uuid())
  action    String   // LOGIN, PASSWORD_CHANGE, TICKET_OPEN, CONTRACT_SIGN, PROFILE_EDIT
  ipAddress String?
  userAgent String?
  details   Json?
  createdAt DateTime @default(now())

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([action])
  @@map("audit_logs")
}
```

### 2.2. Instanciação Prisma (`lib/prisma.ts` e `src/lib/prisma.ts`)

#### Conteúdo integral de `lib/prisma.ts`

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

#### Conteúdo integral de `src/lib/prisma.ts`

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

#### Análise de Singleton e Supavisor Pooler
1. **Singleton incompleto em produção:** Ambos `lib/prisma.ts` e `src/lib/prisma.ts` só atribuem `globalForPrisma.prisma = prisma` quando `process.env.NODE_ENV !== "production"`. Em produção na Vercel (`NODE_ENV === "production"`), o cache no `globalThis` nunca é populado; além disso, como há **dois arquivos distintos** (`lib/prisma.ts` e `src/lib/prisma.ts`) e `tsconfig.json` mapeia `"@/*": ["./*", "./src/*"]`, qualquer import relativo ou via `@/src/lib/prisma` criaria uma segunda instância isolada de `PrismaClient` (embora hoje os arquivos ativos importem `@/lib/prisma`).
2. **Supavisor Pooler:** Não há configuração programática de pool no `PrismaClient` (sem `@prisma/adapter-pg`, sem `pg.Pool` customizado e sem parâmetros de `connection_limit` via código). A configuração do Supavisor Transaction Mode (`?pgbouncer=true&connection_limit=...` na porta `6543`) e conexão direta para migrações (`DIRECT_URL` na porta `5432`) depende exclusivamente das strings fornecidas nas variáveis `DATABASE_URL` e `DIRECT_URL` declaradas em `prisma/schema.prisma`.

### 2.3. Variáveis de Ambiente Referenciadas no Projeto

Lista exata das chaves referenciadas via `process.env.*` e `env(...)` no código-fonte e schema (sem valores):

1. `AUTENTIQUE_API_TOKEN` — `lib/integrations/autentique.ts`
2. `BILLING_EMAIL_FROM` — `app/api/cron/invoices-lifecycle/route.ts`
3. `CONTACT_EMAIL_FROM` — `app/actions/contact.ts`, `app/api/contact/route.ts`
4. `CONTACT_RECIPIENT_EMAIL` — `app/actions/contact.ts`, `app/api/contact/route.ts`
5. `CRON_SECRET` — `app/api/cron/billing/route.ts`, `app/api/cron/invoices-lifecycle/route.ts`, `app/api/cron/tickets-autoclose/route.ts`, `app/api/dev/mail-preview/route.ts`
6. `DATABASE_URL` — `prisma/schema.prisma`
7. `DIRECT_URL` — `prisma/schema.prisma`
8. `INFINITEPAY_API_KEY` — `lib/payment/infinitepay.ts`
9. `INFINITEPAY_HANDLE` — `lib/payment/infinitepay.ts`
10. `MINDSITE_WHATSAPP` — `src/lib/mail/invoiceReminderTemplate.ts`
11. `NEXT_PUBLIC_APP_URL` — `app/actions/adminClients.ts`, `app/actions/tickets.ts`, `app/api/cron/invoices-lifecycle/route.ts`, `lib/payment/infinitepay.ts`
12. `NEXT_PUBLIC_MINDSITE_WHATSAPP` — `src/lib/mail/invoiceReminderTemplate.ts`
13. `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `middleware.ts`, `app/middleware.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`
14. `NEXT_PUBLIC_SUPABASE_URL` — `middleware.ts`, `app/middleware.ts`, `lib/supabase/admin.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`
15. `NODE_ENV` — `app/api/dev/mail-preview/route.ts`, `lib/prisma.ts`, `src/lib/prisma.ts`, `lib/resend.ts`
16. `RESEND_API_KEY` — `app/actions/admin.ts`, `app/actions/adminClients.ts`, `app/actions/contact.ts`, `app/api/contact/route.ts`, `app/api/cron/billing/route.ts`, `app/api/webhooks/infinitepay/route.ts`, `lib/mail/ticketNotificationTemplate.ts`, `lib/resend.ts`
17. `SUPABASE_SERVICE_ROLE_KEY` — `lib/supabase/admin.ts`

> **Nota:** `.env.example` define `NEXT_PUBLIC_SITE_URL`, porém o código-fonte em produção referencia `NEXT_PUBLIC_APP_URL` (e **nunca** lê `NEXT_PUBLIC_SITE_URL`).

---

## 3. Motor de E-mails Transacionais & Régua de Cobrança (Resend + Cron)

### 3.1. Código Completo de `app/api/cron/invoices-lifecycle/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resend } from "@/lib/resend";
import { createInfinitePayCheckoutLink } from "@/lib/payment/infinitepay";
import {
  renderInvoiceReminderEmailHtml,
  getInvoiceReminderSubject,
} from "@/lib/mail/invoiceReminderTemplate";
import {
  renderAdminInvoiceOverdueEmailHtml,
  getAdminInvoiceOverdueSubject,
} from "@/lib/mail/adminInvoiceOverdueTemplate";

const EMAIL_FROM =
  process.env.BILLING_EMAIL_FROM || "MindSite Financeiro <financeiro@mindsite.com.br>";
const REPLY_TO = "contato@mindsite.com.br";
const ADMIN_ALERT_EMAIL = "contato@mindsite.com.br";

/**
 * Obtém os componentes de data (ano, mês, dia) no fuso de Brasília (America/Sao_Paulo)
 */
function getBrasiliaDateParts(date: Date = new Date()): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const year = parseInt(parts.find((p) => p.type === "year")!.value, 10);
  const month = parseInt(parts.find((p) => p.type === "month")!.value, 10) - 1; // 0-indexed
  const day = parseInt(parts.find((p) => p.type === "day")!.value, 10);

  return { year, month, day };
}

/**
 * Calcula a janela de início e fim para um dia específico (com deslocamento em dias)
 * no fuso de Brasília, ampliando a margem para cobrir fuso UTC/BRT no banco.
 */
function getBrasiliaDayRange(offsetDays: number, baseDate: Date = new Date()) {
  const { year, month, day } = getBrasiliaDateParts(baseDate);

  // Início do dia em Brasília (00:00:00 BRT = 03:00:00 UTC)
  // Expandimos a janela de consulta para assegurar compatibilidade com datas salvas em UTC puro
  const targetMidnightUtc = Date.UTC(year, month, day + offsetDays, 0, 0, 0, 0);
  const queryStart = new Date(targetMidnightUtc - 4 * 60 * 60 * 1000);
  const queryEnd = new Date(targetMidnightUtc + 27 * 60 * 60 * 1000);

  const targetDateForDisplay = new Date(Date.UTC(year, month, day + offsetDays, 12, 0, 0));
  const dateFormatted = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(targetDateForDisplay);

  return {
    queryStart,
    queryEnd,
    dateFormatted,
  };
}

/**
 * Formata data no padrão brasileiro DD/MM/AAAA no fuso de Brasília
 */
function formatBrDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

/**
 * Garante link de checkout ativo para a fatura
 */
async function ensureInvoiceCheckoutUrl(inv: {
  id: string;
  invoiceNumber: string;
  totalAmount: unknown;
  gatewayInvoiceUrl: string | null;
  items: Array<{ description: string; amount: unknown }>;
  user: { fullName: string | null; companyName: string | null; email: string; phone: string | null };
}): Promise<string> {
  if (inv.gatewayInvoiceUrl) {
    return inv.gatewayInvoiceUrl;
  }

  try {
    const linkRes = await createInfinitePayCheckoutLink({
      orderNsu: inv.invoiceNumber,
      amountInCents: Math.round(Number(inv.totalAmount) * 100),
      items: inv.items.map((it) => ({
        description: it.description,
        price: Math.round(Number(it.amount) * 100),
        quantity: 1,
      })),
      customer: {
        name: inv.user.fullName || inv.user.companyName || "Cliente",
        email: inv.user.email,
        phone: inv.user.phone || undefined,
      },
    });

    if (linkRes.success && linkRes.url) {
      await prisma.invoice.update({
        where: { id: inv.id },
        data: { gatewayInvoiceUrl: linkRes.url },
      });
      return linkRes.url;
    }
  } catch (err) {
    console.warn(`[Cron Lifecycle] Erro ao gerar link InfinitePay para fatura ${inv.invoiceNumber}:`, err);
  }

  return `${process.env.NEXT_PUBLIC_APP_URL || "https://mindsite.com.br"}/portal`;
}

export async function GET(req: NextRequest) {
  // 1. Validação de segurança via CRON_SECRET
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
  }

  const now = new Date();
  const results = {
    abandoned3H: 0,
    upcoming5D: 0,
    dueToday: 0,
    overdue1D: 0,
    adminAlerts: 0,
    criticalOverdue3D: 0,
    errors: [] as string[],
  };

  try {
    // =========================================================================
    // BUSCA 0 (Abandono recente de checkout 3h - 24h):
    // status PENDING, createdAt <= now - 3h e createdAt >= now - 24h, reminderSentAt == null
    // =========================================================================
    const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const abandoned3HInvoices = await prisma.invoice.findMany({
      where: {
        status: "PENDING",
        createdAt: {
          gte: twentyFourHoursAgo,
          lte: threeHoursAgo,
        },
        reminderSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of abandoned3HInvoices) {
      try {
        const checkoutUrl = await ensureInvoiceCheckoutUrl(inv);
        const clientName = inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({ description: i.description, amount: Number(i.amount) })),
          paymentUrl: checkoutUrl,
          pixCopyPaste: inv.pixCopyPaste,
          stage: "ABANDONED_3H",
        });

        const recipients = [inv.user.email];
        if (inv.user.secondaryEmail && inv.user.secondaryEmail !== inv.user.email) {
          recipients.push(inv.user.secondaryEmail);
        }

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject("ABANDONED_3H", inv.invoiceNumber, totalAmount),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            reminderSentAt: new Date(),
          },
        });

        results.abandoned3H++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(`Erro ABANDONED_3H fatura #${inv.invoiceNumber}: ${msg}`);
      }
    }

    // Janelas de datas com timezone America/Sao_Paulo
    const range5D = getBrasiliaDayRange(5, now);
    const rangeToday = getBrasiliaDayRange(0, now);
    const rangeYesterday = getBrasiliaDayRange(-1, now);
    const range3DaysAgo = getBrasiliaDayRange(-3, now);

    // =========================================================================
    // BUSCA 1 (5 dias antes): status PENDING onde dueDate == NOW + 5 dias e reminderSentAt == null
    // =========================================================================
    const upcomingInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING"] },
        dueDate: {
          gte: range5D.queryStart,
          lte: range5D.queryEnd,
        },
        reminderSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of upcomingInvoices) {
      try {
        const checkoutUrl = await ensureInvoiceCheckoutUrl(inv);
        const clientName = inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({ description: i.description, amount: Number(i.amount) })),
          paymentUrl: checkoutUrl,
          pixCopyPaste: inv.pixCopyPaste,
          stage: "UPCOMING_5D",
        });

        const recipients = [inv.user.email];
        if (inv.user.secondaryEmail && inv.user.secondaryEmail !== inv.user.email) {
          recipients.push(inv.user.secondaryEmail);
        }

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject("UPCOMING_5D", inv.invoiceNumber, totalAmount),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            reminderSentAt: new Date(),
            reminder5DaysSent: true,
          },
        });

        results.upcoming5D++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(`Erro UPCOMING_5D fatura #${inv.invoiceNumber}: ${msg}`);
      }
    }

    // =========================================================================
    // BUSCA 2 (Vence hoje): status PENDING onde dueDate == TODAY e dueTodaySentAt == null
    // =========================================================================
    const dueTodayInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING"] },
        dueDate: {
          gte: rangeToday.queryStart,
          lte: rangeToday.queryEnd,
        },
        dueTodaySentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of dueTodayInvoices) {
      try {
        const checkoutUrl = await ensureInvoiceCheckoutUrl(inv);
        const clientName = inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({ description: i.description, amount: Number(i.amount) })),
          paymentUrl: checkoutUrl,
          pixCopyPaste: inv.pixCopyPaste,
          stage: "DUE_TODAY",
        });

        const recipients = [inv.user.email];
        if (inv.user.secondaryEmail && inv.user.secondaryEmail !== inv.user.email) {
          recipients.push(inv.user.secondaryEmail);
        }

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject("DUE_TODAY", inv.invoiceNumber, totalAmount),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            dueTodaySentAt: new Date(),
            dueDaySent: true,
          },
        });

        results.dueToday++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(`Erro DUE_TODAY fatura #${inv.invoiceNumber}: ${msg}`);
      }
    }

    // =========================================================================
    // BUSCA 3 (1 dia vencida): onde dueDate == YESTERDAY e overdueSentAt == null
    // Atualiza status para OVERDUE, despacha e-mail para o cliente e alerta dark para admin
    // =========================================================================
    const overdue1DInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING", "OVERDUE"] },
        dueDate: {
          gte: rangeYesterday.queryStart,
          lte: rangeYesterday.queryEnd,
        },
        overdueSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of overdue1DInvoices) {
      try {
        const checkoutUrl = await ensureInvoiceCheckoutUrl(inv);
        const clientName = inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);
        const projectName =
          inv.user.projects[0]?.name ||
          inv.items[0]?.description ||
          "Plataforma Web MindSite";

        // 1. E-mail de cobrança para o cliente (Tema Claro)
        const clientEmailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({ description: i.description, amount: Number(i.amount) })),
          paymentUrl: checkoutUrl,
          pixCopyPaste: inv.pixCopyPaste,
          stage: "OVERDUE_1D",
        });

        const recipients = [inv.user.email];
        if (inv.user.secondaryEmail && inv.user.secondaryEmail !== inv.user.email) {
          recipients.push(inv.user.secondaryEmail);
        }

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject("OVERDUE_1D", inv.invoiceNumber, totalAmount),
          html: clientEmailHtml,
        });

        // 2. Alerta interno administrativo para contato@mindsite.com.br (Tema Dark)
        const adminEmailHtml = renderAdminInvoiceOverdueEmailHtml({
          clientName,
          document: inv.user.document,
          projectName,
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          totalAmount,
          dueDate: dueDateFormatted,
          daysOverdue: 1,
          clientEmail: inv.user.email,
          clientPhone: inv.user.phone,
          adminInvoiceUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://mindsite.com.br"}/admin`,
        });

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: ADMIN_ALERT_EMAIL,
          subject: getAdminInvoiceOverdueSubject({
            clientName,
            projectName,
            totalAmount,
          }),
          html: adminEmailHtml,
        });

        // 3. Atualiza status no banco e timestamps de auditoria
        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            status: "OVERDUE",
            overdueSentAt: new Date(),
            overdue1DaySent: true,
            adminAlertSentAt: new Date(),
          },
        });

        results.overdue1D++;
        results.adminAlerts++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(`Erro OVERDUE_1D fatura #${inv.invoiceNumber}: ${msg}`);
      }
    }

    // =========================================================================
    // BUSCA 4 (3+ dias vencida): dueDate <= NOW - 3 dias, status OVERDUE e criticalOverdueSentAt == null
    // =========================================================================
    const criticalOverdueInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["OVERDUE", "PENDING"] },
        dueDate: {
          lte: range3DaysAgo.queryEnd,
        },
        criticalOverdueSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of criticalOverdueInvoices) {
      try {
        const checkoutUrl = await ensureInvoiceCheckoutUrl(inv);
        const clientName = inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({ description: i.description, amount: Number(i.amount) })),
          paymentUrl: checkoutUrl,
          pixCopyPaste: inv.pixCopyPaste,
          stage: "OVERDUE_3D",
        });

        const recipients = [inv.user.email];
        if (inv.user.secondaryEmail && inv.user.secondaryEmail !== inv.user.email) {
          recipients.push(inv.user.secondaryEmail);
        }

        await resend.emails.send({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject("OVERDUE_3D", inv.invoiceNumber, totalAmount),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            status: "OVERDUE",
            criticalOverdueSentAt: new Date(),
            critical2DaysSent: true,
          },
        });

        results.criticalOverdue3D++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(`Erro OVERDUE_3D fatura #${inv.invoiceNumber}: ${msg}`);
      }
    }

    return NextResponse.json(
      {
        success: true,
        summary: results,
      },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    console.error("[Cron Invoices Lifecycle] Erro geral na execução:", message);
    return NextResponse.json({ error: message, details: results }, { status: 500 });
  }
}
```

### 3.2. Código Completo do Cron Legado (`app/api/cron/billing/route.ts` — não agendado no `vercel.json`)

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import { createInfinitePayCheckoutLink } from "@/lib/payment/infinitepay";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function GET(req: NextRequest) {
    // Valida autenticidade do disparo do Cron
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const now = new Date();
    const adminAlertEmail = "contato@mindsite.com.br";

    try {
        // 1. Busca todas as faturas pendentes com seus itens e dados do cliente
        const pendingInvoices = await prisma.invoice.findMany({
            where: {
                status: { in: ["PENDING", "OVERDUE"] },
            },
            include: {
                user: true,
                items: true,
            },
        });

        for (const inv of pendingInvoices) {
            const dueDate = new Date(inv.dueDate);
            const diffTime = dueDate.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // > 0 futuro, < 0 passado

            // Assegura que a fatura possua um link ativo da InfinitePay
            let checkoutUrl = inv.gatewayInvoiceUrl;
            if (!checkoutUrl) {
                const linkRes = await createInfinitePayCheckoutLink({
                    orderNsu: inv.invoiceNumber,
                    amountInCents: Math.round(Number(inv.totalAmount) * 100),
                    items: inv.items.map((it) => ({
                        description: it.description,
                        price: Math.round(Number(it.amount) * 100),
                        quantity: 1,
                    })),
                    customer: {
                        name: inv.user.fullName || "Cliente",
                        email: inv.user.email,
                        phone: inv.user.phone || undefined,
                    },
                });

                if (linkRes.success && linkRes.url) {
                    checkoutUrl = linkRes.url;
                    await prisma.invoice.update({
                        where: { id: inv.id },
                        data: { gatewayInvoiceUrl: checkoutUrl },
                    });
                }
            }

            const clientName = inv.user.fullName || "Cliente";
            const valorFormatado = `R$ ${Number(inv.totalAmount).toFixed(2).replace(".", ",")}`;

            // A) 5 Dias Antes do Vencimento (D-5)
            if (diffDays <= 5 && diffDays > 0 && !inv.reminder5DaysSent) {
                await resend.emails.send({
                    from: "MindSite Financeiro <financeiro@mindsite.com.br>",
                    to: inv.user.email,
                    subject: `Lembrete de Pagamento: Sua fatura vence em ${diffDays} dias (${valorFormatado})`,
                    html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2>Lembrete de Fatura Próxima</h2>
              <p>Olá, <strong>${clientName}</strong>.</p>
              <p>Sua fatura <strong>${inv.invoiceNumber}</strong> no valor de <strong>${valorFormatado}</strong> vence em ${dueDate.toLocaleDateString("pt-BR")}.</p>
              <p>Você pode liquidar diretamente via Pix ou Cartão pelo link abaixo:</p>
              <p><a href="${checkoutUrl}" style="background:#002bba; color:#fff; padding:12px 20px; text-decoration:none; border-radius:4px; display:inline-block; font-weight:bold;">Pagar com Pix ou Cartão</a></p>
            </div>
          `,
                });

                await prisma.invoice.update({
                    where: { id: inv.id },
                    data: { reminder5DaysSent: true },
                });
            }

            // B) Na Data do Vencimento (D0)
            if (diffDays === 0 && !inv.dueDaySent) {
                await resend.emails.send({
                    from: "MindSite Financeiro <financeiro@mindsite.com.br>",
                    to: inv.user.email,
                    subject: `Sua fatura MindSite vence HOJE (${valorFormatado})`,
                    html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2 style="color: #002bba;">Vencimento Hoje</h2>
              <p>Olá, <strong>${clientName}</strong>.</p>
              <p>Informamos que a sua fatura <strong>${inv.invoiceNumber}</strong> no valor de <strong>${valorFormatado}</strong> vence na data de hoje.</p>
              <p><a href="${checkoutUrl}" style="background:#002bba; color:#fff; padding:12px 20px; text-decoration:none; border-radius:4px; display:inline-block; font-weight:bold;">Acessar Checkout (Pix ou Cartão)</a></p>
            </div>
          `,
                });

                await prisma.invoice.update({
                    where: { id: inv.id },
                    data: { dueDaySent: true },
                });
            }

            // C) 1 Dia Após o Vencimento (D+1) — Alerta de Vencido + Aviso ao Dono
            if (diffDays === -1 && !inv.overdue1DaySent) {
                // Marca fatura como atrasada
                await prisma.invoice.update({
                    where: { id: inv.id },
                    data: { status: "OVERDUE", overdue1DaySent: true },
                });

                // E-mail para o cliente
                await resend.emails.send({
                    from: "MindSite Financeiro <financeiro@mindsite.com.br>",
                    to: [inv.user.email, ...(inv.user.secondaryEmail ? [inv.user.secondaryEmail] : [])],
                    subject: `Aviso de Fatura Vencida — ${inv.invoiceNumber}`,
                    html: `
            <div style="font-family: sans-serif; padding: 20px; border-left: 4px solid #ef4444;">
              <h2 style="color: #ef4444;">Fatura em Atraso</h2>
              <p>Olá, <strong>${clientName}</strong>.</p>
              <p>Identificamos que o pagamento da fatura <strong>${inv.invoiceNumber}</strong> (${valorFormatado}) não foi registrado na data de ontem.</p>
              <p>Para manter os serviços de hospedagem e chamados técnicos ativos, efetue a regularização:</p>
              <p><a href="${checkoutUrl}" style="background:#ef4444; color:#fff; padding:12px 20px; text-decoration:none; border-radius:4px; display:inline-block; font-weight:bold;">Regularizar Fatura Agora</a></p>
            </div>
          `,
                });

                // E-mail para Danilo (Alerta Administrativo)
                await resend.emails.send({
                    from: "Alerta Financeiro MindSite <alertas@mindsite.com.br>",
                    to: adminAlertEmail,
                    subject: `⚠️ Inadimplência D+1: ${clientName} (${valorFormatado})`,
                    html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h3>Alerta de Pagamento Não Realizado</h3>
              <p>O cliente <strong>${clientName}</strong> (${inv.user.email}) não liquidou a fatura <strong>${inv.invoiceNumber}</strong> no vencimento.</p>
              <p><strong>Valor:</strong> ${valorFormatado}</p>
              <p><strong>Itens:</strong></p>
              <ul>${inv.items.map((i) => `<li>${i.description} — R$ ${Number(i.amount).toFixed(2)}</li>`).join("")}</ul>
            </div>
          `,
                });
            }

            // D) 2 Dias Após o Vencimento (D+2) — Cobrança Crítica
            if (diffDays <= -2 && !inv.critical2DaysSent) {
                await resend.emails.send({
                    from: "MindSite Cobrança <financeiro@mindsite.com.br>",
                    to: [inv.user.email, ...(inv.user.secondaryEmail ? [inv.user.secondaryEmail] : [])],
                    subject: `URGENTE: Regularização de Pendência Financeira — ${inv.invoiceNumber}`,
                    html: `
            <div style="font-family: sans-serif; padding: 20px; border-left: 4px solid #dc2626;">
              <h2 style="color: #dc2626;">Aviso Importante de Suspensão</h2>
              <p>Olá, <strong>${clientName}</strong>.</p>
              <p>A fatura <strong>${inv.invoiceNumber}</strong> no valor de <strong>${valorFormatado}</strong> permanece em aberto há mais de 48 horas.</p>
              <p>Evite a suspensão preventiva do seu ambiente e contas de e-mail regularizando o débito:</p>
              <p><a href="${checkoutUrl}" style="background:#dc2626; color:#fff; padding:12px 20px; text-decoration:none; border-radius:4px; display:inline-block; font-weight:bold;">Regularizar Débito Imediatamente</a></p>
            </div>
          `,
                });

                await prisma.invoice.update({
                    where: { id: inv.id },
                    data: { critical2DaysSent: true },
                });
            }
        }

        return NextResponse.json({ success: true, processed: pendingInvoices.length }, { status: 200 });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Erro desconhecido";
        console.error("Erro na rotina de cobrança:", message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
```

### 3.3. Cliente Resend (`lib/resend.ts`) e Arquivos em `lib/mail/*` e `src/lib/mail/*`

#### `lib/resend.ts`
```ts
import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;

if (!apiKey && process.env.NODE_ENV !== "production") {
  console.warn(
    "[Mindsite] AVISO: RESEND_API_KEY não configurada no ambiente. Verifique o arquivo .env.local",
  );
}

export const resend = new Resend(apiKey || "");
```

#### `lib/mail/adminInvoiceOverdueTemplate.ts` (re-export)
```ts
export * from "@/src/lib/mail/adminInvoiceOverdueTemplate";
```

#### `src/lib/mail/adminInvoiceOverdueTemplate.ts` (implementação)
```ts
export interface AdminInvoiceOverdueProps {
  clientName: string;
  document?: string | null;
  projectName: string;
  invoiceId?: string;
  invoiceNumber: string;
  totalAmount?: number;
  amount?: number;
  dueDate: string; // DD/MM/AAAA
  daysOverdue: number;
  clientEmail: string;
  clientPhone?: string | null;
  adminInvoiceUrl?: string;
}

export function getAdminInvoiceOverdueSubject(params: {
  clientName: string;
  projectName: string;
  totalAmount?: number;
  amount?: number;
}): string {
  const finalAmount = params.totalAmount ?? params.amount ?? 0;
  const amountStr = Number(finalAmount).toFixed(2).replace(".", ",");
  return `🚨 [ALERTA DE INADIMPLÊNCIA] Fatura Vencida: ${params.clientName} - ${params.projectName} (R$ ${amountStr})`;
}

export function renderAdminInvoiceOverdueEmailHtml(params: AdminInvoiceOverdueProps): string {
  const finalAmount = params.totalAmount ?? params.amount ?? 0;
  const formattedAmount = `R$ ${Number(finalAmount).toFixed(2).replace(".", ",")}`;
  const adminUrl = params.adminInvoiceUrl || "https://mindsite.com.br/admin";

  // Formatação do telefone e link WhatsApp do cliente
  const rawPhone = params.clientPhone || "";
  const phoneDigits = rawPhone.replace(/\D/g, "");
  const phoneClean = phoneDigits.startsWith("55") ? phoneDigits.slice(2) : phoneDigits;
  const whatsappUrl = phoneClean
    ? `https://wa.me/55${phoneClean}?text=${encodeURIComponent(
      `Olá ${params.clientName}, identificamos uma pendência financeira referente à fatura #${params.invoiceNumber} no valor de ${formattedAmount}, vencida em ${params.dueDate}. Segue link para regularização:`
    )}`
    : null;

  const daysOverdueText =
    params.daysOverdue <= 1
      ? "1 dia em atraso"
      : `${params.daysOverdue} dias em atraso`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Alerta de Inadimplência — MindSite Interno</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #0a0a0c; font-family: 'JetBrains Mono', Consolas, Monaco, monospace; -webkit-font-smoothing: antialiased; color: #eeeae8;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 640px; margin: 0 auto; background-color: #111114; border: 1px solid #1f1f24; border-radius: 8px; overflow: hidden; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6);">
    
    <!-- Header Alerta Interno Dark -->
    <tr>
      <td style="padding: 24px 32px; background-color: #0d0d10; border-bottom: 1px solid #1f1f24;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #ef4444; background-color: rgba(220, 38, 38, 0.15); border: 1px solid rgba(220, 38, 38, 0.4); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                ALERTA DIRETORIA
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #71717a; margin-top: 6px; letter-spacing: 0.02em;">
                REF #${params.invoiceNumber}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline e Destaque de Valor -->
    <tr>
      <td style="padding: 32px 32px 20px 32px; background-color: #111114;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #ef4444; margin-bottom: 8px; font-weight: 700;">
          FATURA VENCIDA NÃO LIQUIDADA
        </div>
        <h1 style="margin: 0 0 16px 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 800; color: #ffffff;">
          ${params.clientName}
        </h1>
        <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #a1a1aa;">
          O sistema automático de régua de cobrança detectou o vencimento da fatura <strong>#${params.invoiceNumber}</strong> sem baixa registrada no gateway de pagamento.
        </p>
      </td>
    </tr>

    <!-- Card de Dados Estruturados -->
    <tr>
      <td style="padding: 0 32px 24px 32px; background-color: #111114;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #0d0d10; border: 1px solid #1f1f24; border-radius: 6px; overflow: hidden; margin-bottom: 24px;">
          
          <!-- Cliente / Razão Social -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase; width: 38%;">
              Cliente / Razão Social:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 12px; color: #ffffff; font-weight: 700;">
              ${params.clientName} ${params.document ? `<span style="color: #819ffe; font-weight: normal; margin-left: 6px;">(${params.document})</span>` : ""}
            </td>
          </tr>

          <!-- Projeto Vinculado -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase;">
              Projeto Vinculado:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 12px; color: #819ffe; font-weight: 700;">
              ${params.projectName}
            </td>
          </tr>

          <!-- Fatura ID & Número -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase;">
              Fatura / Número:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 12px; color: #ffffff; font-weight: 700;">
              #${params.invoiceNumber} <span style="font-size: 10px; color: #52525b; margin-left: 6px;">ID: ${params.invoiceId}</span>
            </td>
          </tr>

          <!-- Valor em Atraso -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase;">
              Valor em Atraso:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 15px; color: #ef4444; font-weight: 800;">
              ${formattedAmount}
            </td>
          </tr>

          <!-- Data de Vencimento com cálculo visual de atraso -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase;">
              Data de Vencimento:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 12px; color: #ffffff;">
              <strong style="color: #f87171;">${params.dueDate}</strong>
              <span style="display: inline-block; margin-left: 8px; padding: 2px 8px; background-color: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 3px; font-size: 10px; color: #fca5a5; font-weight: 700;">
                ${daysOverdueText}
              </span>
            </td>
          </tr>

          <!-- E-mail de Contato -->
          <tr>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 11px; color: #71717a; text-transform: uppercase;">
              E-mail de Contato:
            </td>
            <td style="padding: 12px 16px; border-bottom: 1px solid #1f1f24; font-size: 12px;">
              <a href="mailto:${params.clientEmail}" style="color: #819ffe; text-decoration: underline;">
                ${params.clientEmail}
              </a>
            </td>
          </tr>

          <!-- Telefone com Link tel: -->
          <tr>
            <td style="padding: 12px 16px; font-size: 11px; color: #71717a; text-transform: uppercase;">
              Telefone / Contato:
            </td>
            <td style="padding: 12px 16px; font-size: 12px;">
              ${rawPhone
      ? `<a href="tel:${phoneDigits}" style="color: #819ffe; text-decoration: underline;">${rawPhone}</a>`
      : `<span style="color: #71717a;">Não informado</span>`
    }
            </td>
          </tr>
        </table>

        <!-- Ação Direta de Cobrança (Botão Verde para WhatsApp) -->
        ${whatsappUrl
      ? `
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 14px;">
          <tr>
            <td align="center">
              <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #22c55e; color: #0a0a0c; padding: 14px 20px; font-size: 12px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; border-radius: 6px; text-align: center; box-shadow: 0 4px 16px rgba(34, 197, 94, 0.25);">
                💬 COBRAR DIRETAMENTE VIA WHATSAPP &nbsp;→
              </a>
            </td>
          </tr>
        </table>`
      : ""
    }

        <!-- Atalho do Painel Admin (Botão Secundário) -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${adminUrl}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #1f1f24; border: 1px solid #2e2e36; color: #ffffff; padding: 12px 20px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; border-radius: 6px; text-align: center;">
                ⚙️ ACESSAR FATURA NO PAINEL ADMINISTRATIVO &nbsp;→
              </a>
            </td>
          </tr>
        </table>

        <!-- Rodapé do Alerta -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #1f1f24; padding-top: 16px;">
          <tr>
            <td style="font-size: 10px; color: #71717a; line-height: 1.5; text-align: center;">
              Disparo automatizado pelo motor da MindSite às 08:00 BRT (11:00 UTC).<br />
              Para suspender o SLA de desenvolvimento ou bloquear credenciais, acesse o painel master.
            </td>
          </tr>
        </table>

      </td>
    </tr>

  </table>
</body>
</html>
`;
}
```

#### `lib/mail/invoiceReminderTemplate.ts` (re-export)
```ts
export * from "@/src/lib/mail/invoiceReminderTemplate";
```

#### `src/lib/mail/invoiceReminderTemplate.ts` (implementação)
```ts
export type InvoiceReminderStage =
  | "ABANDONED_3H"
  | "UPCOMING_5D"
  | "DUE_TODAY"
  | "OVERDUE_1D"
  | "OVERDUE_3D";

export interface InvoiceReminderItem {
  description: string;
  amount: number;
}

export interface InvoiceReminderProps {
  clientName: string;
  invoiceNumber: string;
  dueDate: string; // Ex: "28/10/2026"
  totalAmount: number;
  items: InvoiceReminderItem[];
  paymentUrl: string;
  pixCopyPaste?: string | null;
  stage: InvoiceReminderStage;
  mindsitePhone?: string;
}

interface StageMetadata {
  badgeText: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
  heading: string;
  messageText: string;
  dueBoxAccent: string;
  subjectPrefix: string;
}

function getStageMetadata(
  stage: InvoiceReminderStage,
  clientName: string,
  invoiceNumber: string
): StageMetadata {
  switch (stage) {
    case "ABANDONED_3H":
      return {
        badgeText: "FATURA DISPONÍVEL",
        badgeColor: "#002bba",
        badgeBg: "rgba(0, 43, 186, 0.08)",
        badgeBorder: "rgba(0, 43, 186, 0.25)",
        heading: "Fatura Disponível para Pagamento",
        messageText: `Olá, <strong style="color: #0f0f0f;">${clientName}</strong>. Identificamos que a sua fatura #${invoiceNumber} foi gerada para liquidação e aguarda confirmação de pagamento. Para sua comodidade e continuidade dos serviços, você pode liquidá-la diretamente via Pix Copia e Cola ou Cartão de Crédito pelo link seguro abaixo.`,
        dueBoxAccent: "#002bba",
        subjectPrefix: "Lembrete: Fatura Disponível",
      };
    case "UPCOMING_5D":
      return {
        badgeText: "LEMBRETE DE VENCIMENTO",
        badgeColor: "#002bba",
        badgeBg: "rgba(0, 43, 186, 0.08)",
        badgeBorder: "rgba(0, 43, 186, 0.25)",
        heading: "Lembrete de Vencimento",
        messageText: `Olá, <strong style="color: #0f0f0f;">${clientName}</strong>. Gostaríamos de lembrar que sua fatura vence em 5 dias. Para sua comodidade e continuidade dos serviços de sustentação, você já pode realizar a liquidação antecipada via Cartão de Crédito ou Pix.`,
        dueBoxAccent: "#002bba",
        subjectPrefix: "Lembrete de Vencimento",
      };
    case "DUE_TODAY":
      return {
        badgeText: "VENCIMENTO HOJE",
        badgeColor: "#d97706",
        badgeBg: "rgba(217, 119, 6, 0.10)",
        badgeBorder: "rgba(217, 119, 6, 0.30)",
        heading: "Sua Fatura Vence Hoje",
        messageText: `Olá, <strong style="color: #0f0f0f;">${clientName}</strong>. Lembramos que a sua fatura vence na data de hoje. Efetue a liquidação direta para manter seus serviços operando com total tranquilidade e evitar qualquer pausa nos atendimentos.`,
        dueBoxAccent: "#d97706",
        subjectPrefix: "Vence Hoje",
      };
    case "OVERDUE_1D":
      return {
        badgeText: "FATURA VENCIDA",
        badgeColor: "#dc2626",
        badgeBg: "rgba(220, 38, 38, 0.10)",
        badgeBorder: "rgba(220, 38, 38, 0.30)",
        heading: "Aviso de Fatura Vencida",
        messageText: `Olá, <strong style="color: #0f0f0f;">${clientName}</strong>. Identificamos que o pagamento da fatura #${invoiceNumber} não foi confirmado até o vencimento no dia anterior. Solicitamos a regularização para evitar a incidência de encargos ou bloqueio de novas demandas.`,
        dueBoxAccent: "#dc2626",
        subjectPrefix: "Fatura Vencida",
      };
    case "OVERDUE_3D":
      return {
        badgeText: "AVISO DE SUSPENSÃO",
        badgeColor: "#991b1b",
        badgeBg: "rgba(153, 27, 27, 0.12)",
        badgeBorder: "rgba(153, 27, 27, 0.35)",
        heading: "Aviso de Suspensão de Serviços",
        messageText: `Olá, <strong style="color: #0f0f0f;">${clientName}</strong>. Constatamos uma pendência financeira em aberto há mais de 3 dias. Comunicamos o <strong style="color: #991b1b;">risco iminente de congelamento dos SLAs de sustentação</strong>, suporte técnico prioritário e serviços em nuvem. Regularize agora para restabelecer a normalidade.`,
        dueBoxAccent: "#991b1b",
        subjectPrefix: "URGENTE: Risco de Suspensão",
      };
  }
}

export function renderInvoiceReminderEmailHtml(params: InvoiceReminderProps): string {
  const meta = getStageMetadata(params.stage, params.clientName, params.invoiceNumber);

  // Formata telefone MindSite para link WhatsApp (wa.me/55${phoneClean})
  const defaultPhone = "11999999999";
  const rawPhone =
    params.mindsitePhone ||
    process.env.NEXT_PUBLIC_MINDSITE_WHATSAPP ||
    process.env.MINDSITE_WHATSAPP ||
    defaultPhone;
  const digitsOnly = rawPhone.replace(/\D/g, "");
  const phoneClean = digitsOnly.startsWith("55") ? digitsOnly.slice(2) : digitsOnly;
  const whatsappUrl = `https://wa.me/55${phoneClean}?text=${encodeURIComponent(
    `Olá, sou cliente MindSite e gostaria de tratar sobre a fatura #${params.invoiceNumber}`
  )}`;

  const itemsHtml = params.items && params.items.length > 0
    ? params.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 14px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.5; color: #1f2937;">
          ${item.description}
        </td>
        <td align="right" style="padding: 14px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, Monaco, monospace; font-size: 13px; font-weight: 700; color: #0f0f0f; white-space: nowrap;">
          R$ ${item.amount.toFixed(2).replace(".", ",")}
        </td>
      </tr>`
      )
      .join("")
    : `
      <tr>
        <td style="padding: 14px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.5; color: #1f2937;">
          Serviços de Desenvolvimento e Infraestrutura Web
        </td>
        <td align="right" style="padding: 14px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, Monaco, monospace; font-size: 13px; font-weight: 700; color: #0f0f0f; white-space: nowrap;">
          R$ ${params.totalAmount.toFixed(2).replace(".", ",")}
        </td>
      </tr>`;

  const totalFormatado = `R$ ${params.totalAmount.toFixed(2).replace(".", ",")}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${meta.heading} — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #f9f7f7; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0f0f0f;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e5e5; border-radius: 8px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.05); overflow: hidden;">
    
    <!-- Topo com Logo MindSite e Tag do Estágio -->
    <tr>
      <td style="padding: 24px 32px; background-color: #ffffff; border-bottom: 1px solid #e5e5e5;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: ${meta.badgeColor}; background-color: ${meta.badgeBg}; border: 1px solid ${meta.badgeBorder}; padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                ${meta.badgeText}
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                REF #${params.invoiceNumber}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline e Apresentação do Estágio -->
    <tr>
      <td style="padding: 32px 32px 20px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 14px 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 800; letter-spacing: -0.02em; color: #0f0f0f;">
          ${meta.heading}
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #4b5563;">
          ${meta.messageText}
        </p>
      </td>
    </tr>

    <!-- Tabela com Discriminação de Serviços e Total Consolidado -->
    <tr>
      <td style="padding: 0 32px 24px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e5e5; border-radius: 6px; overflow: hidden; background-color: #ffffff; margin-bottom: 20px;">
          <thead>
            <tr style="background-color: #f9f7f7;">
              <th align="left" style="padding: 12px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #6b7280;">
                DISCRIMINAÇÃO DO SERVIÇO
              </th>
              <th align="right" style="padding: 12px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #6b7280;">
                SUBTOTAL
              </th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
            <tr style="background-color: #f9f7f7;">
              <td style="padding: 16px; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #0f0f0f;">
                VALOR TOTAL CONSOLIDADO
              </td>
              <td align="right" style="padding: 16px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 20px; font-weight: 800; color: #002bba;">
                ${totalFormatado}
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Box de Vencimento com a Data Formatada -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #e5e5e5; border-left: 4px solid ${meta.dueBoxAccent}; border-radius: 4px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 14px 18px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: 700; letter-spacing: 0.05em;">
                    DATA DE VENCIMENTO
                  </td>
                  <td align="right" style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 14px; font-weight: 800; color: ${meta.badgeColor};">
                    ${params.dueDate}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Botão Primário em Destaque: PAGAR COM CARTÃO OU PIX -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${params.paymentUrl}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 6px; text-align: center; box-shadow: 0 4px 16px rgba(0, 43, 186, 0.25);">
                PAGAR COM CARTÃO OU PIX &nbsp;→
              </a>
            </td>
          </tr>
        </table>

        <!-- Código Pix Copia e Cola em Bloco Mono Destacado caso exista -->
        ${params.pixCopyPaste
      ? `
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px dashed #d1d5db; border-radius: 6px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #374151; letter-spacing: 0.08em; margin-bottom: 8px;">
                CÓDIGO PIX COPIA E COLA:
              </span>
              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; padding: 12px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; line-height: 1.4; color: #1f2937; word-break: break-all; border-radius: 4px;">
                ${params.pixCopyPaste}
              </div>
            </td>
          </tr>
        </table>`
      : ""
    }

        <!-- Seção de Links Úteis no Rodapé -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #e5e5e5; padding-top: 20px; margin-top: 8px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #002bba; letter-spacing: 0.05em; margin-bottom: 10px;">
                LINKS ÚTEIS E ATENDIMENTO
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="https://mindsite.com.br/portal" target="_blank" rel="noopener noreferrer" style="font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Acessar Área do Cliente (Portal)
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="https://mindsite.com.br" target="_blank" rel="noopener noreferrer" style="font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Visitar Site Oficial da MindSite
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" style="font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #16a34a; text-decoration: underline;">
                      → Falar com Financeiro via WhatsApp
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0 0 0; font-size: 12px; color: #6b7280; line-height: 1.5;">
                    Dúvidas ou auxílio? Responda a este e-mail (<a href="mailto:contato@mindsite.com.br" style="color: #002bba; text-decoration: underline;">contato@mindsite.com.br</a>) ou utilize os atalhos acima.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #e5e5e5; text-align: center;">
        <p style="margin: 0 0 4px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 600; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital — CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #6b7280;">
          Infraestrutura em Nuvem, Engenharia de Software e Sustentação Digital
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}

export function getInvoiceReminderSubject(
  stage: InvoiceReminderStage,
  invoiceNumber: string,
  totalAmount: number
): string {
  const valorFormatado = `R$ ${totalAmount.toFixed(2).replace(".", ",")}`;
  switch (stage) {
    case "ABANDONED_3H":
      return `Lembrete: Fatura #${invoiceNumber} disponível para pagamento — MindSite`;
    case "UPCOMING_5D":
      return `Lembrete de Vencimento: Fatura #${invoiceNumber} vence em 5 dias (${valorFormatado})`;
    case "DUE_TODAY":
      return `Sua fatura MindSite #${invoiceNumber} vence HOJE (${valorFormatado})`;
    case "OVERDUE_1D":
      return `Aviso de Fatura Vencida: Fatura #${invoiceNumber} (${valorFormatado})`;
    case "OVERDUE_3D":
      return `URGENTE: Risco de Suspensão de Serviços — Fatura #${invoiceNumber} (${valorFormatado})`;
  }
}
```

#### `lib/mail/ticketNotificationTemplate.ts` (único arquivo em `lib/mail/*` que invoca `resend.emails.send`)
```ts
import { resend } from "@/lib/resend";

export type TicketNotificationType = "NOVA_MENSAGEM" | "AGUARDANDO_CLIENTE";

export interface TicketNotificationEmailProps {
  clientName: string;
  ticketNumber: number;
  ticketTitle: string;
  messageSnippet: string;
  actionUrl?: string;
  type: TicketNotificationType;
}

export function renderTicketNotificationEmailHtml(params: TicketNotificationEmailProps): string {
  const portalUrl = params.actionUrl || "https://mindsite.com.br/portal/chamados";
  const isAwaiting = params.type === "AGUARDANDO_CLIENTE";

  const badgeText = isAwaiting ? "HOMOLOGAÇÃO" : "NOVA RESPOSTA TÉCNICA";
  const badgeColor = isAwaiting ? "#f59e0b" : "#819ffe";
  const badgeBg = isAwaiting ? "rgba(245, 158, 11, 0.12)" : "rgba(129, 159, 254, 0.12)";
  const badgeBorder = isAwaiting ? "rgba(245, 158, 11, 0.3)" : "rgba(129, 159, 254, 0.3)";

  const titleText = isAwaiting
    ? "Demanda Concluída — Aguardando Validação"
    : "Nova Interação no seu Chamado";

  const introText = isAwaiting
    ? `Olá, <strong>${params.clientName}</strong>. Concluimos os ajustes do seu chamado <strong>#${params.ticketNumber}</strong> e disponibilizou para sua homologação.`
    : `Olá, <strong>${params.clientName}</strong>. Enviamos uma nova resposta no seu chamado <strong>#${params.ticketNumber}</strong>.`;

  const safeMessage = params.messageSnippet.replace(/\n/g, "<br />");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isAwaiting ? "Homologação de Chamado" : "Nova Resposta no Chamado"} — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #0a0a0c; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; color: #eeeae8;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #111114; border: 1px solid #1f1f24; border-radius: 8px; overflow: hidden; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45);">
    
    <!-- Topo / Header Institucional Dark -->
    <tr>
      <td style="padding: 28px 32px; background-color: #0d0d10; border-bottom: 1px solid #1f1f24;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: ${badgeColor}; background-color: ${badgeBg}; border: 1px solid ${badgeBorder}; padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                ${badgeText}
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #8f9098; margin-top: 6px; letter-spacing: 0.02em;">
                REF #${params.ticketNumber}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline e Apresentação -->
    <tr>
      <td style="padding: 36px 32px 24px 32px;">
        <h1 style="margin: 0 0 14px 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 800; letter-spacing: -0.02em; color: #f9f7f7;">
          ${titleText}
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
          ${introText}
        </p>
      </td>
    </tr>

    <!-- Card de Conteúdo do Chamado -->
    <tr>
      <td style="padding: 0 32px 28px 32px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #1f1f24; border-radius: 6px; overflow: hidden; background-color: #0e0e11; margin-bottom: 24px;">
          <tr>
            <td style="padding: 14px 18px; border-bottom: 1px solid #1f1f24; width: 30%; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #8f9098;">
              Título:
            </td>
            <td style="padding: 14px 18px; border-bottom: 1px solid #1f1f24; font-family: 'Manrope', sans-serif; font-size: 14px; font-weight: 700; color: #f9f7f7;">
              ${params.ticketTitle}
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding: 18px; background-color: #141418;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #8f9098; margin-bottom: 8px;">
                ${isAwaiting ? "Instruções de Resolução:" : "Conteúdo da Mensagem:"}
              </span>
              <div style="font-family: 'Manrope', sans-serif; font-size: 14px; line-height: 1.6; color: #eeeae8; background-color: #0b0b0e; border: 1px solid #1f1f24; border-left: 3px solid #002bba; padding: 14px 16px; border-radius: 4px;">
                ${safeMessage}
              </div>
            </td>
          </tr>
        </table>

        ${isAwaiting
      ? `
        <!-- Box Informativo de Prazo 72h SLA -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 6px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px 20px;">
              <span style="display: block; font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #f59e0b; margin-bottom: 6px;">
                ⚠️ PRAZO DE VALIDAÇÃO: 72 HORAS
              </span>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #d4d4d8;">
                Por favor, acesse o link abaixo e valide a solução. Caso não haja manifestação ou contestação em até <strong>72 horas</strong>, o chamado será considerado concluído e encerrado automaticamente pelo sistema de SLA.
              </p>
            </td>
          </tr>
        </table>
        `
      : ""
    }

        <!-- CTA Principal -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding-top: 10px;">
              <a href="${portalUrl}" target="_blank" style="display: inline-block; width: 100%; box-sizing: border-box; text-align: center; padding: 16px 28px; background-color: #002bba; color: #ffffff; text-decoration: none; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 15px; font-weight: 700; border-radius: 4px; letter-spacing: -0.01em; box-shadow: 0 4px 14px rgba(0, 43, 186, 0.4);">
                ${isAwaiting ? "Acessar Portal & Homologar Chamado →" : "Visualizar Chamado na Área Logada →"}
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Footer Institucional Dark -->
    <tr>
      <td style="padding: 24px 32px; background-color: #0b0b0e; border-top: 1px solid #1f1f24; text-align: center;">
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #71717a; font-family: 'Manrope', sans-serif;">
          MindSite Soluções Digitais • Suporte Técnico e Sustentação de Aplicações
        </p>
        <p style="margin: 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; color: #52525b; text-transform: uppercase; letter-spacing: 0.05em;">
          Mensagem automática transacional • Disparada via Resend API
        </p>
      </td>
    </tr>

  </table>
</body>
</html>`;
}

export async function sendTicketNotificationEmail(params: {
  to: string;
  clientName: string;
  ticketNumber: number;
  ticketTitle: string;
  messageSnippet: string;
  actionUrl?: string;
  type: TicketNotificationType;
  subject?: string;
  attachments?: Array<{ filename: string; content: Buffer }>;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[MindSite Mail] RESEND_API_KEY não configurada. Notificação não enviada.");
    return { success: false, error: "RESEND_API_KEY não configurada" };
  }

  const subject =
    params.subject ||
    `[Chamado #${params.ticketNumber}] ${params.ticketTitle} — ${params.type === "AGUARDANDO_CLIENTE"
      ? "Resolução Pendente de Aceite"
      : "Nova Resposta da Equipe Técnica"
    }`;

  const html = renderTicketNotificationEmailHtml(params);

  try {
    const { data, error } = await resend.emails.send({
      from: "MindSite <no-reply@mindsite.com.br>",
      to: params.to,
      subject,
      html,
      ...(params.attachments && params.attachments.length > 0 ? { attachments: params.attachments } : {}),
    });

    if (error) {
      console.error("[MindSite Mail] Erro ao disparar notificação via Resend:", error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro desconhecido ao enviar e-mail";
    console.error("[MindSite Mail] Exceção ao enviar notificação:", msg);
    return { success: false, error: msg };
  }
}
```

#### `src/lib/mail/ticketNotificationTemplate.ts` (re-export)
```ts
export * from "@/lib/mail/ticketNotificationTemplate";
```

#### Demais templates em `lib/mail/*` e `src/lib/mail/*`
> Os arquivos em `src/lib/mail/` abaixo são re-exports de uma linha apontando para `lib/mail/`:
> - `src/lib/mail/invoiceTemplate.ts`: `export * from "../../../lib/mail/invoiceTemplate";`
> - `src/lib/mail/leadTemplate.ts`: `export * from "../../../lib/mail/leadTemplate";`
> - `src/lib/mail/newProjectTemplate.ts`: `export * from "@/lib/mail/newProjectTemplate";`
> - `src/lib/mail/ticketCreatedTemplate.ts`: `export * from "../../../lib/mail/ticketCreatedTemplate";`
> - `src/lib/mail/welcomeTemplate.ts`: `export * from "../../../lib/mail/welcomeTemplate";`

**`lib/mail/invoiceTemplate.ts`:**
```ts
export interface InvoiceItem {
  description: string;
  amount: number;
}

export interface InvoiceEmailProps {
  clientName: string;
  invoiceNumber: string;
  totalAmount: number;
  dueDate: string;
  items: InvoiceItem[];
  paymentUrl: string;
  pixCopyPaste?: string;
}

export function renderInvoiceEmailHtml(params: InvoiceEmailProps): string {
  const itemsHtml = params.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.5; color: #1f2937;">
          ${item.description}
        </td>
        <td align="right" style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, Monaco, monospace; font-size: 13px; font-weight: 700; color: #0f0f0f; white-space: nowrap;">
          R$ ${item.amount.toFixed(2).replace(".", ",")}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fatura Emitida — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #eeeae8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0f0f0f;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2dedc; border-radius: 6px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); overflow: hidden;">
    
    <!-- Header Institucional com Fundo Claro e Alto Contraste -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-bottom: 2px solid #eeeae8;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #002bba; background-color: rgba(0, 43, 186, 0.08); border: 1px solid rgba(0, 43, 186, 0.25); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                FATURA EMITIDA
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                REF #${params.invoiceNumber}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline e Apresentação -->
    <tr>
      <td style="padding: 36px 32px 24px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 24px; line-height: 1.25; font-weight: 800; letter-spacing: -0.02em; color: #0f0f0f;">
          Fatura MindSite
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #4b5563;">
          Olá, <strong style="color: #0f0f0f;">${params.clientName}</strong>. Emitimos uma fatura referente a serviços de desenvolvimento, manutenção e ou infraestrutura digital. Confira abaixo a discriminação detalhada dos serviços e efetue a liquidação direta via Pix ou Cartão de Crédito.
        </p>
      </td>
    </tr>

    <!-- Tabela de Itens Faturados -->
    <tr>
      <td style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #eeeae8; border-radius: 4px; overflow: hidden; background-color: #fdfcfb; margin-bottom: 24px;">
          <thead>
            <tr style="background-color: #f4f1f0;">
              <th align="left" style="padding: 12px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #4b5563;">
                DISCRIMINAÇÃO DO SERVIÇO
              </th>
              <th align="right" style="padding: 12px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #4b5563;">
                SUBTOTAL
              </th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
            <tr style="background-color: #f9f7f7;">
              <td style="padding: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #0f0f0f;">
                TOTAL CONSOLIDADO
              </td>
              <td align="right" style="padding: 16px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 22px; font-weight: 800; color: #002bba;">
                R$ ${params.totalAmount.toFixed(2).replace(".", ",")}
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Box de Vencimento com Alerta Visual -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #eeeae8; border-left: 4px solid #002bba; border-radius: 4px; margin-bottom: 28px;">
          <tr>
            <td style="padding: 14px 18px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: 600; letter-spacing: 0.05em;">
                    DATA DE VENCIMENTO
                  </td>
                  <td align="right" style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 14px; font-weight: 800; color: #dc2626;">
                    ${params.dueDate}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Botão Principal de Liquidação InfinitePay -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${params.paymentUrl}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 14px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 4px; text-align: center; box-shadow: 0 4px 14px rgba(0, 43, 186, 0.25);">
                Pagar com Cartão ou Pix &nbsp;→
              </a>
            </td>
          </tr>
        </table>

        <!-- Bloco Pix Copia e Cola (quando disponível) -->
        ${params.pixCopyPaste
      ? `
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px dashed #d1d5db; border-radius: 4px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #374151; letter-spacing: 0.08em; margin-bottom: 8px;">
                CÓDIGO PIX COPIA E COLA:
              </span>
              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; padding: 12px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; line-height: 1.4; color: #1f2937; word-break: break-all; border-radius: 3px;">
                ${params.pixCopyPaste}
              </div>
            </td>
          </tr>
        </table>`
      : ""
    }

        <!-- Seção de Links Úteis e Portal do Cliente -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #eeeae8; padding-top: 24px; margin-top: 8px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #002bba; letter-spacing: 0.05em; margin-bottom: 12px;">
                LINKS ÚTEIS E ATALHOS RÁPIDOS
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="https://mindsite.com.br/portal" target="_blank" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Acessar Área do Cliente / Portal
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="https://mindsite.com.br" target="_blank" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Conhecer nossos Serviços / Visitar Site Oficial
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0 0 0; font-size: 12px; color: #6b7280; line-height: 1.5;">
                    Dúvidas ou Suporte? <a href="https://mindsite.com.br/portal" target="_blank" style="color: #002bba; font-weight: 600; text-decoration: underline;">Abra um chamado no portal</a> ou responda diretamente a este e-mail (<a href="mailto:contato@mindsite.com.br" style="color: #002bba; text-decoration: underline;">contato@mindsite.com.br</a>).
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #eeeae8; text-align: center;">
        <p style="margin: 0 0 4px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 600; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital — CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #6b7280;">
          Infraestrutura, Desenvolvimento Web e Soluções Digitais de Alta Performance
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}
```

**`lib/mail/ticketCreatedTemplate.ts`:**
```ts
export interface TicketNotificationEmailProps {
  clientName: string;
  ticketNumber: number;
  ticketTitle: string;
  category: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  slaHours: number;
  slaDueAt: string;
  description: string;
  projectName: string;
  portalUrl?: string;
}

export function renderTicketNotificationEmailHtml(params: TicketNotificationEmailProps): string {
  const portalLink = params.portalUrl || "https://mindsite.com.br/portal";

  const categoryLabels = {
    BASIC: "BÁSICO (SLA: 24h)",
    INTERMEDIATE: "INTERMEDIÁRIO (SLA: 72h)",
    ADVANCED: "AVANÇADO (SLA: 7 dias / 168h)",
  };

  const safeCategory = categoryLabels[params.category] || params.category;
  const safeDescription = params.description.replace(/\n/g, "<br />");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Novo Chamado Aberto — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #eeeae8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0f0f0f;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2dedc; border-radius: 6px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); overflow: hidden;">
    
    <!-- Header Institucional com Fundo Claro e Alto Contraste -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-bottom: 2px solid #eeeae8;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #002bba; background-color: rgba(0, 43, 186, 0.08); border: 1px solid rgba(0, 43, 186, 0.25); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                CHAMADO REGISTRADO
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                REF #${params.ticketNumber}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline e Apresentação -->
    <tr>
      <td style="padding: 36px 32px 24px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 24px; line-height: 1.25; font-weight: 800; letter-spacing: -0.02em; color: #0f0f0f;">
          Abertura de Chamado Técnico
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #4b5563;">
          Olá, <strong style="color: #0f0f0f;">${params.clientName}</strong>. A equipe técnica da <strong>MindSite</strong> registrou um novo chamado de manutenção/ajuste para o seu projeto <strong style="color: #0f0f0f;">${params.projectName}</strong>. Acompanhe a demanda e o prazo de entrega diretamente pela sua Área Logada.
        </p>
      </td>
    </tr>

    <!-- Detalhes do Chamado -->
    <tr>
      <td style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #eeeae8; border-radius: 4px; overflow: hidden; background-color: #fdfcfb; margin-bottom: 24px;">
          <tr>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; width: 35%; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6b7280;">
              Título da Demanda:
            </td>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 700; color: #0f0f0f;">
              ${params.ticketTitle}
            </td>
          </tr>
          <tr>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6b7280;">
              Complexidade / SLA:
            </td>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; color: #002bba;">
              ${safeCategory}
            </td>
          </tr>
          <tr>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6b7280;">
              Prazo Estimado de SLA:
            </td>
            <td style="padding: 14px 16px; border-bottom: 1px solid #eeeae8; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; color: #dc2626;">
              ${params.slaDueAt} (${params.slaHours}h úteis)
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding: 16px; background-color: #f9f7f7;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6b7280; margin-bottom: 8px;">
                Descrição Detalhada do Chamado:
              </span>
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.6; color: #1f2937; background-color: #ffffff; padding: 12px 14px; border: 1px solid #eeeae8; border-radius: 4px;">
                ${safeDescription}
              </div>
            </td>
          </tr>
        </table>

        <!-- Botão Principal de Acesso ao Portal -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${portalLink}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 14px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 4px; text-align: center; box-shadow: 0 4px 14px rgba(0, 43, 186, 0.25);">
                Acessar Portal do Cliente &nbsp;→
              </a>
            </td>
          </tr>
        </table>

        <!-- Seção de Links Úteis e Portal do Cliente -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #eeeae8; padding-top: 24px; margin-top: 8px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #002bba; letter-spacing: 0.05em; margin-bottom: 12px;">
                LINKS ÚTEIS E ATALHOS RÁPIDOS
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="${portalLink}" target="_blank" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Acompanhar Chamados no Portal do Cliente
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;">
                    <a href="https://mindsite.com.br" target="_blank" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; color: #002bba; text-decoration: underline;">
                      → Conhecer nossos Serviços / Visitar Site Oficial
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0 0 0; font-size: 12px; color: #6b7280; line-height: 1.5;">
                    Dúvidas ou atualizações? Você pode responder e anexar arquivos diretamente neste chamado pela sua Área Logada ou contatar <a href="mailto:contato@mindsite.com.br" style="color: #002bba; font-weight: 600; text-decoration: underline;">contato@mindsite.com.br</a>.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #eeeae8; text-align: center;">
        <p style="margin: 0 0 4px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 600; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital — CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #6b7280;">
          Infraestrutura, Desenvolvimento Web e Soluções Digitais de Alta Performance
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}
```

**`lib/mail/newProjectTemplate.ts`:**
```ts
import { formatLocalDate } from "@/lib/utils";

export interface NewProjectInstallmentItem {
  installmentNumber: number;
  scheduledDate: string;
  amount: number;
  description?: string | null;
}

export interface NewProjectEmailProps {
  clientName: string;
  projectName: string;
  domain?: string | null;
  description?: string | null;
  setupAmount: number;
  installments: NewProjectInstallmentItem[];
  sustainabilityPlan: string;
  sustainabilityAmount?: number;
  sustainabilityStartDate?: string | null;
  portalUrl?: string;
}

export function renderNewProjectNotificationEmailHtml(params: NewProjectEmailProps): string {
  const portalUrl = params.portalUrl || "https://mindsite.com.br/portal";

  // Montagem da tabela de parcelas de implantação
  const installmentsHtml =
    params.installments && params.installments.length > 0
      ? params.installments
        .map((inst) => {
          const dateStr = formatLocalDate(inst.scheduledDate);
          const desc = inst.description || `Parcela 0${inst.installmentNumber}`;
          return `
            <tr>
              <td style="padding: 12px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 13px; color: #1f2937;">
                <strong>#${inst.installmentNumber}</strong> — ${desc}
              </td>
              <td align="center" style="padding: 12px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; color: #4b5563;">
                ${dateStr}
              </td>
              <td align="right" style="padding: 12px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; color: #0f0f0f; white-space: nowrap;">
                R$ ${Number(inst.amount).toFixed(2).replace(".", ",")}
              </td>
            </tr>`;
        })
        .join("")
      : `
        <tr>
          <td colspan="3" style="padding: 14px 16px; text-align: center; color: #6b7280; font-size: 13px;">
            Condição comercial negociada à vista ou sob demanda.
          </td>
        </tr>`;

  // Detalhes do Plano de Sustentação
  let sustPlanLabel = "Não Contratado";
  if (params.sustainabilityPlan === "ESSENTIAL") sustPlanLabel = "Plano Essential";
  else if (params.sustainabilityPlan === "DEVELOPMENT") sustPlanLabel = "Plano Development";
  else if (params.sustainabilityPlan === "ADVANCED") sustPlanLabel = "Plano Advanced";
  else if (params.sustainabilityPlan === "CUSTOM") sustPlanLabel = "Plano Customizado";
  else if (params.sustainabilityPlan && params.sustainabilityPlan !== "NONE") sustPlanLabel = params.sustainabilityPlan;

  const sustAmountFormatted =
    params.sustainabilityAmount && params.sustainabilityAmount > 0
      ? `R$ ${Number(params.sustainabilityAmount).toFixed(2).replace(".", ",")}/mês`
      : params.sustainabilityPlan === "DEVELOPMENT"
        ? "R$ 300,00/mês"
        : params.sustainabilityPlan === "ADVANCED"
          ? "R$ 700,00/mês"
          : params.sustainabilityPlan === "ESSENTIAL"
            ? "R$ 100,00/mês"
            : "Incluso / Sob Demanda";

  const sustStartDateFormatted = params.sustainabilityStartDate
    ? formatLocalDate(params.sustainabilityStartDate)
    : "Imediatamente após a entrega do projeto";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Novo Projeto Cadastrado — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #eeeae8; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0f0f0f;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e5e5; border-radius: 6px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); overflow: hidden;">
    
    <!-- Header Institucional com Fundo Claro e Badge -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-bottom: 2px solid #e5e5e5;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #002bba; background-color: rgba(0, 43, 186, 0.08); border: 1px solid rgba(0, 43, 186, 0.25); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                NOVO PROJETO CADASTRADO
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Saudação e Destaque do Projeto -->
    <tr>
      <td style="padding: 32px 32px 20px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 12px 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 800; color: #0f0f0f;">
          Novo Projeto Oficializado no Ecossistema MindSite
        </h1>
        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
          Olá, <strong style="color: #0f0f0f;">${params.clientName}</strong>. Registramos oficialmente o seu novo projeto em nossa infraestrutura SaaS. Abaixo estão discriminados o escopo acordado, a estrutura de parcelamento do setup e as diretrizes do plano de sustentação técnica contratado.
        </p>
      </td>
    </tr>

    <!-- Card com Detalhes do Projeto -->
    <tr>
      <td style="padding: 0 32px 24px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #e5e5e5; border-radius: 6px; padding: 18px 20px;">
          <tr>
            <td>
              <div style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #002bba; margin-bottom: 6px;">
                IDENTIFICAÇÃO DO PROJETO
              </div>
              <div style="font-family: 'Manrope', sans-serif; font-size: 18px; font-weight: 800; color: #0f0f0f; margin-bottom: 4px;">
                ${params.projectName}
              </div>
              ${params.domain
      ? `<div style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; color: #6b7280; margin-bottom: 12px;">
                      Domínio Oficial: <a href="https://${params.domain.replace(/^https?:\/\//, "")}" target="_blank" style="color: #002bba; text-decoration: none; font-weight: 600;">${params.domain}</a>
                    </div>`
      : ""
    }
              ${params.description
      ? `<div style="font-size: 13px; line-height: 1.5; color: #4b5563; border-top: 1px solid #e5e5e5; padding-top: 12px; margin-top: 8px;">
                      <strong style="color: #0f0f0f;">Escopo & Entregas:</strong> ${params.description}
                    </div>`
      : ""
    }
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Condições de Setup & Cronograma de Parcelas -->
    <tr>
      <td style="padding: 0 32px 24px 32px; background-color: #ffffff;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px;">
          <h2 style="margin: 0; font-family: 'Manrope', sans-serif; font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #0f0f0f;">
            Condições Comerciais de Setup & Implantação
          </h2>
          <span style="font-family: 'JetBrains Mono', monospace; font-size: 14px; font-weight: 700; color: #002bba;">
            Total: R$ ${Number(params.setupAmount).toFixed(2).replace(".", ",")}
          </span>
        </div>

        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e5e5; border-radius: 4px; overflow: hidden; background-color: #ffffff;">
          <thead>
            <tr style="background-color: #f4f1f0;">
              <th align="left" style="padding: 10px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4b5563;">
                PARCELA / DISCRIMINAÇÃO
              </th>
              <th align="center" style="padding: 10px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4b5563;">
                VENCIMENTO
              </th>
              <th align="right" style="padding: 10px 16px; border-bottom: 1px solid #e5e5e5; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4b5563;">
                VALOR
              </th>
            </tr>
          </thead>
          <tbody>
            ${installmentsHtml}
          </tbody>
        </table>
      </td>
    </tr>

    <!-- Plano de Sustentação Contratado -->
    <tr>
      <td style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e5e5; border-radius: 6px; background-color: #f9f7f7; padding: 18px 20px;">
          <tr>
            <td>
              <div style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #002bba; margin-bottom: 6px;">
                PLANO DE SUSTENTAÇÃO & EVOLUÇÃO CONTÍNUA
              </div>
              <div style="font-family: 'Manrope', sans-serif; font-size: 16px; font-weight: 800; color: #0f0f0f; margin-bottom: 6px;">
                ${sustPlanLabel} — <span style="color: #002bba;">${sustAmountFormatted}</span>
              </div>
              <div style="font-size: 12px; color: #4b5563; line-height: 1.5;">
                <strong>Início da Vigência Mensal:</strong> ${sustStartDateFormatted}
              </div>
              <div style="font-size: 12px; color: #6b7280; line-height: 1.5; margin-top: 4px;">
                Inclui monitoramento de integridade, atualizações de segurança de dependências, backups em nuvem e suporte técnico prioritário através de abertura de chamados no portal.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Botão de Ação CTA -->
    <tr>
      <td align="center" style="padding: 0 32px 36px 32px; background-color: #ffffff;">
        <a href="${portalUrl}" target="_blank" style="display: inline-block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; text-align: center; padding: 16px 24px; font-family: 'Manrope', -apple-system, sans-serif; font-size: 14px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; text-decoration: none; border-radius: 4px; box-shadow: 0 4px 12px rgba(0, 43, 186, 0.25);">
          ACESSAR ÁREA DO CLIENTE →
        </a>
      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #e5e5e5; font-size: 12px; line-height: 1.6; color: #6b7280;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0">
          <tr>
            <td align="left">
              <strong style="color: #0f0f0f;">MindSite Agência Digital</strong><br />
              Tecnologia, Design & Infraestrutura em Alta Performance.<br />
              Dúvidas ou alinhamentos de escopo: <a href="mailto:contato@mindsite.com.br" style="color: #002bba; text-decoration: none; font-weight: 600;">contato@mindsite.com.br</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

  </table>
</body>
</html>`;
}
```

**`lib/mail/welcomeTemplate.ts`:**
```ts
export interface WelcomeEmailProps {
  clientName: string;
  loginUrl: string;
  userEmail: string;
  temporaryPassword?: string;
  projectName: string;
  planName: string;
  planBenefits: string[];
  contractSignUrl?: string;
}

export function renderWelcomeEmailHtml(params: WelcomeEmailProps): string {
  const benefitsList = params.planBenefits
    .map(
      (benefit) => `
      <tr>
        <td style="padding: 6px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.5; color: #a1a1aa;">
          <span style="color: #002bba; font-family: 'JetBrains Mono', monospace; font-weight: 700; margin-right: 8px;">✓</span>
          ${benefit}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Acesso à sua Infraestrutura — MindSite</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 16px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 48px 16px; background-color: #0a0a0c; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #111114; border: 1px solid #222227; border-radius: 2px;">
    
    <!-- Topbar / Header Responsivo -->
    <tr>
      <td style="padding: 24px 32px; border-bottom: 1px solid #1f1f24;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #819ffe; background-color: rgba(0, 43, 186, 0.2); border: 1px solid rgba(129, 159, 254, 0.35); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                AMBIENTE ATIVADO
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #71717a; margin-top: 6px; letter-spacing: 0.02em;">
                MINDSITE // SaaS 
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline Hero -->
    <tr>
      <td style="padding: 40px 32px 28px 32px;">
        <h1 style="margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 28px; line-height: 1.15; font-weight: 700; letter-spacing: -0.03em; color: #ffffff;">
          Sua infraestrutura digital está pronta para operar.
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
          Olá, <strong style="color: #ffffff;">${params.clientName}</strong>. Criamos seu ambiente dedicado para acompanhamento de chamados técnicos, métricas de SLA e gestão do projeto <strong style="color: #ffffff;">${params.projectName}</strong>.
        </p>
      </td>
    </tr>

    <!-- Box de Credenciais (Terminal Style) -->
    <tr>
      <td style="padding: 0 32px 32px 32px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #070709; border: 1px solid #222227; border-left: 3px solid #002bba;">
          <tr>
            <td style="padding: 20px;">
              <span style="display: block; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 10px; letter-spacing: 0.15em; text-transform: uppercase; color: #71717a; margin-bottom: 14px;">
                // Credenciais de Autenticação
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; color: #71717a; width: 85px;">PORTAL:</td>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; color: #e4e4e7;">
                    <a href="${params.loginUrl}" target="_blank" style="color: #3b82f6; text-decoration: none;">${params.loginUrl}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; color: #71717a;">USUÁRIO:</td>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; color: #ffffff; font-weight: 600;">${params.userEmail}</td>
                </tr>
                ${
                  params.temporaryPassword
                    ? `
                <tr>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; color: #71717a;">SENHA:</td>
                  <td style="padding: 4px 0;">
                    <code style="font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; background-color: #18181b; padding: 2px 6px; border: 1px solid #27272a; color: #60a5fa; border-radius: 2px;">${params.temporaryPassword}</code>
                  </td>
                </tr>`
                    : ""
                }
              </table>
              <span style="display: block; font-size: 11px; color: #71717a; margin-top: 14px; font-style: italic;">
                * No primeiro acesso, será solicitada a criação da sua senha definitiva.
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Detalhes do Plano Contratado -->
    <tr>
      <td style="padding: 0 32px 36px 32px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #1f1f24; padding-top: 24px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #e4e4e7; font-weight: 700; margin-bottom: 12px;">
                PLANO CONTRATADO: <span style="color: #002bba;">${params.planName}</span>
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                ${benefitsList}
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- CTA Principal -->
    <tr>
      <td style="padding: 0 32px 36px 32px; text-align: center;">
        <table border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto; width: 100%;">
          <tr>
            <td align="center">
              <a href="${params.loginUrl}" target="_blank" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; text-decoration: none; border-radius: 2px; text-align: center;">
                Acessar Portal do Cliente &nbsp;→
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Bloco de Contrato Autentique (se houver) -->
    ${
      params.contractSignUrl
        ? `
    <tr>
      <td style="padding: 0 32px 36px 32px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #0d1117; border: 1px solid #1e293b; padding: 18px 20px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #38bdf8; letter-spacing: 0.05em; margin-bottom: 6px;">
                Formalização Contratual
              </span>
              <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.5; color: #94a3b8;">
                O termo de prestação de serviços e SLA está disponível para coleta da sua assinatura digital via Autentique.
              </p>
              <a href="${params.contractSignUrl}" target="_blank" style="font-family: 'JetBrains Mono', monospace, Consolas; font-size: 12px; font-weight: 700; color: #ffffff; text-decoration: underline;">
                Assinar Documento Digital →
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
        : `
    <tr>
      <td style="padding: 0 32px 32px 32px; text-align: center;">
        <span style="font-size: 12px; color: #71717a; font-style: italic;">
          O contrato de prestação de serviços será anexado à sua Área Logada após a homologação inicial.
        </span>
      </td>
    </tr>`
    }

    <!-- Footer Corporativo -->
    <tr>
      <td style="padding: 28px 32px; background-color: #070709; border-top: 1px solid #1f1f24; text-align: center;">
        <p style="margin: 0 0 6px 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 11px; color: #52525b; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital — CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: 'JetBrains Mono', monospace, Consolas; font-size: 11px; color: #3f3f46;">
          Dúvidas? Responda a este e-mail ou utilize <a href="mailto:contato@mindsite.com.br" style="color: #71717a; text-decoration: underline;">contato@mindsite.com.br</a>
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}
```

**`lib/mail/leadTemplate.ts`** (template de leads):
```ts
/**
 * Template de e-mail institucional para notificação de novos leads capturados
 * Identidade visual oficial MindSite (Dark Mode, Acentos #002bba, tipografia moderna).
 */

export interface LeadEmailPayload {
  name: string;
  company?: string | null;
  email: string;
  phone?: string | null;
  message: string;
  submittedAt?: Date | string;
}

/**
 * Escapa caracteres HTML para prevenir injeção de código em clientes de e-mail.
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m] || m);
}

/**
 * Gera o template HTML responsivo e limpo para notificação interna de novos leads.
 */
export function renderLeadEmailHtml(data: LeadEmailPayload): string {
  const safeName = escapeHtml(data.name.trim());
  const safeCompany = data.company && data.company.trim() ? escapeHtml(data.company.trim()) : "Não informada";
  const safeEmail = escapeHtml(data.email.trim().toLowerCase());
  const safePhone = data.phone && data.phone.trim() ? escapeHtml(data.phone.trim()) : "Não informado";
  const safeMessage = escapeHtml(data.message.trim()).replace(/\n/g, "<br />");

  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(data.submittedAt ? new Date(data.submittedAt) : new Date());

  const mailtoReply = `mailto:${safeEmail}?subject=${encodeURIComponent(`Re: Contato MindSite - Projeto ${data.company || safeName}`)}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Novo Lead Capturado - MindSite</title>
    <style>
      body {
        margin: 0;
        padding: 0;
        background-color: #0c0d10;
        font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        color: #d1d5db;
        -webkit-font-smoothing: antialiased;
      }
      table {
        border-spacing: 0;
      }
      td {
        padding: 0;
      }
      img {
        border: 0;
      }
      .code-font {
        font-family: 'JetBrains Mono', SFMono-Regular, Consolas, Monaco, monospace;
      }
      @media only screen and (max-width: 480px) {
        .header-table td {
          display: block !important;
          width: 100% !important;
          text-align: center !important;
        }
        .header-badge-cell {
          padding-top: 16px !important;
          text-align: center !important;
        }
        .header-logo-cell {
          text-align: center !important;
        }
        .header-logo-cell img {
          margin: 0 auto !important;
        }
      }
      @media only screen and (max-width: 600px) {
        .email-card {
          width: 100% !important;
          border-radius: 0 !important;
        }
        .content-cell {
          padding: 24px 18px !important;
        }
        .field-label {
          display: block !important;
          width: 100% !important;
          padding-bottom: 4px !important;
        }
        .field-value {
          display: block !important;
          width: 100% !important;
          padding-left: 0 !important;
        }
      }
    </style>
  </head>
  <body style="background-color: #0c0d10; margin: 0; padding: 36px 12px; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto;">
      <!-- Main Card -->
      <tr>
        <td class="email-card" style="background-color: #14161b; border: 1px solid #282b33; border-radius: 8px; overflow: hidden; box-shadow: 0 8px 30px rgba(0, 0, 0, 0.4);">
          <!-- Card Header with Accent Border -->
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="background-color: #002bba; height: 3px; font-size: 1px; line-height: 1px;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding: 28px 32px 24px 32px; background: linear-gradient(180deg, #181a22 0%, #14161b 100%); border-bottom: 1px solid #242730;">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 24px;">
                  <tr>
                    <td class="header-logo-cell" align="left" valign="middle">
                      <a href="https://mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                        <img 
                          src="https://mindsite.com.br/img/logo-email.png" 
                          alt="MindSite" 
                          width="72" 
                          height="72" 
                          style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                        />
                      </a>
                    </td>
                    <td class="header-badge-cell" align="right" valign="middle">
                      <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #819ffe; background-color: rgba(0, 43, 186, 0.2); border: 1px solid rgba(129, 159, 254, 0.4); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                        NOVO CONTATO COMERCIAL
                      </span>
                      <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                        VITRINE WEB
                      </div>
                    </td>
                  </tr>
                </table>
                <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0 0 6px 0; letter-spacing: -0.5px; line-height: 1.3;">
                  ${safeName}
                </h1>
                <p style="color: #9ca3af; font-size: 13px; margin: 0; line-height: 1.5;">
                  Recebido em: <span style="color: #d1d5db;">${formattedDate}</span>
                </p>
              </td>
            </tr>

            <!-- Card Body -->
            <tr>
              <td class="content-cell" style="padding: 28px 32px;">
                <h2 class="code-font" style="font-family: 'JetBrains Mono', Consolas, monospace; color: #819ffe; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 16px 0;">
                  // Detalhes do Lead
                </h2>

                <!-- Fields Table -->
                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px; border: 1px solid #242730; border-radius: 6px; background-color: #0e1014; overflow: hidden;">
                  <tr>
                    <td class="field-label" width="34%" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #8c93a3; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                      Nome do Lead:
                    </td>
                    <td class="field-value" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #ffffff; font-size: 14px; font-weight: 600;">
                      ${safeName}
                    </td>
                  </tr>
                  <tr>
                    <td class="field-label" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #8c93a3; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                      Empresa:
                    </td>
                    <td class="field-value" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #ffffff; font-size: 14px;">
                      ${safeCompany}
                    </td>
                  </tr>
                  <tr>
                    <td class="field-label" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #8c93a3; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                      E-mail de Contato:
                    </td>
                    <td class="field-value" style="padding: 12px 16px; border-bottom: 1px solid #1f2229; color: #819ffe; font-size: 14px; font-family: 'JetBrains Mono', Consolas, monospace;">
                      <a href="${mailtoReply}" style="color: #819ffe; text-decoration: underline;">${safeEmail}</a>
                    </td>
                  </tr>
                  <tr>
                    <td class="field-label" style="padding: 12px 16px; color: #8c93a3; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                      Telefone:
                    </td>
                    <td class="field-value" style="padding: 12px 16px; color: #ffffff; font-size: 14px; font-family: 'JetBrains Mono', Consolas, monospace;">
                      ${
                        data.phone && data.phone.trim()
                          ? `<a href="tel:${data.phone.replace(/[^0-9+]/g, "")}" style="color: #ffffff; text-decoration: none;">${safePhone}</a>`
                          : safePhone
                      }
                    </td>
                  </tr>
                </table>

                <!-- Message Box -->
                <h2 class="code-font" style="font-family: 'JetBrains Mono', Consolas, monospace; color: #819ffe; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 10px 0;">
                  // Descrição do Projeto / Mensagem
                </h2>
                <div style="background-color: #0b0c10; border-left: 3px solid #002bba; border-top: 1px solid #242730; border-right: 1px solid #242730; border-bottom: 1px solid #242730; border-radius: 4px; padding: 18px 20px; color: #e5e7eb; font-size: 14px; line-height: 1.6; margin-bottom: 28px; word-break: break-word;">
                  ${safeMessage}
                </div>

                <!-- Call to action button -->
                <table border="0" cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td align="center" style="padding: 6px 0 12px 0;">
                      <a href="${mailtoReply}" target="_blank" style="display: inline-block; background-color: #002bba; color: #ffffff; padding: 13px 28px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 4px; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 4px 14px rgba(0, 43, 186, 0.4);">
                        Responder ao Lead →
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 22px 32px; background-color: #0e1014; border-top: 1px solid #242730; text-align: center;">
                <p style="color: #6b7280; font-size: 11px; margin: 0 0 6px 0; font-family: 'JetBrains Mono', Consolas, monospace; line-height: 1.5;">
                  MindSite Agência Digital — CNPJ 19.725.535/0001-58<br />
                  Este e-mail é gerado automaticamente pelo formulário de contato do site.
                </p>
                <span style="display: inline-block; color: #4b5563; font-size: 10px; font-family: 'JetBrains Mono', Consolas, monospace;">
                  Disparado com segurança via Resend API • MindSite Ecosystem
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
```

### 3.4. Demais Disparadores Diretos de E-mail via `resend.emails.send` no Repositório

| Origem | Remetente (`from`) | Verifica `{ data, error }`? |
| :--- | :--- | :--- |
| `app/api/cron/invoices-lifecycle/route.ts` (6 chamadas) | `process.env.BILLING_EMAIL_FROM \|\| "MindSite Financeiro <financeiro@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `app/api/cron/billing/route.ts` (5 chamadas, cron legado) | `"MindSite Financeiro <financeiro@mindsite.com.br>"`, `"Alerta Financeiro MindSite <alertas@mindsite.com.br>"`, `"MindSite Cobrança <financeiro@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `app/api/webhooks/infinitepay/route.ts` (linha 220) | `"MindSite Financeiro <financeiro@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `app/actions/admin.ts` (`createTicketForClientAction`, linha 1035) | `"MindSite Suporte <suporte@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `app/actions/admin.ts` (`issueImmediateInvoiceAction`, linha 1311) | `"MindSite Financeiro <financeiro@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `app/actions/adminClients.ts` (`createClientWithProjectsAction`, linha 202) | `"MindSite <contato@mindsite.com.br>"` | **SIM** (`if (emailResult.error)` loga no console e prossegue sem falhar a action) |
| `app/actions/adminClients.ts` (`addProjectToClientAction`, linha 589) | `"MindSite <no-reply@mindsite.com.br>"` | **NÃO** — apenas `try/catch` |
| `lib/mail/ticketNotificationTemplate.ts` (`sendTicketNotificationEmail`, linha 202) | `"MindSite <no-reply@mindsite.com.br>"` | **SIM** (`if (error)` retorna `{ success: false, error: error.message }`) |
| `app/api/contact/route.ts` (linha 54) | `process.env.CONTACT_EMAIL_FROM \|\| "MindSite <no-reply@mindsite.com.br>"` | **SIM** (`if (error)` retorna HTTP 400) |
| `app/actions/contact.ts` (linha 87) | `process.env.CONTACT_EMAIL_FROM \|\| "Mindsite <no-reply@mindsite.com.br>"` | **SIM** (`if (resendError)` retorna `{ error: true, ... }`) |

### 3.5. Análise Crítica Específica — Motor de E-mails e Régua

1. **Verificação `{ data, error }` vs `try/catch` (falha silenciosa de domínio/SPF/DKIM):**
   - Na SDK do Resend (`"resend": "^6.32.0"`), `resend.emails.send(...)` retorna uma `Promise<{ data, error }>` e **não lança exceção** para erros da API REST (como `403 domain not verified`, erro de SPF/DKIM, remetente não autorizado ou `422 invalid payload`).
   - Em **`app/api/cron/invoices-lifecycle/route.ts`**, todas as **6 chamadas** a `await resend.emails.send(...)` (linhas 186, 255, 319, 389, 412 e 483) descartam o retorno `{ data, error }`. Como estão apenas dentro de blocos `try/catch`, se a API do Resend responder com `{ data: null, error: ... }`:
     - nenhuma exceção é lançada;
     - o banco **é atualizado mesmo assim** (`reminderSentAt`, `reminder5DaysSent`, `dueTodaySentAt`, `dueDaySent`, `overdueSentAt`, `overdue1DaySent`, `adminAlertSentAt`, `criticalOverdueSentAt`, `critical2DaysSent`, e `status: "OVERDUE"`);
     - `results.abandoned3H++`, `results.upcoming5D++`, `results.dueToday++`, `results.overdue1D++`, `results.adminAlerts++`, `results.criticalOverdue3D++` são incrementados como sucesso;
     - nenhuma entrada vai para `results.errors`.
   - O mesmo defeito ocorre em `app/api/webhooks/infinitepay/route.ts` (linha 220), `app/actions/admin.ts` (linhas 1035 e 1311), `app/actions/adminClients.ts` (linha 589) e `app/api/cron/billing/route.ts`.
   - Adicionalmente, em `app/actions/admin.ts` e `app/actions/tickets.ts`, quando `sendTicketNotificationEmail` é chamado e retorna `{ success: false }` (pois ele trata `error` internamente e **não** rejeita a Promise), o `.catch(...)` no chamador nunca é disparado e o retorno `{ success: false }` é ignorado.

2. **O cron `invoices-lifecycle` converte `ContractInstallment` (`SCHEDULED`) ou contratos `SUSTAINABILITY` em faturas?**
   - **Não.** O arquivo `app/api/cron/invoices-lifecycle/route.ts` **não** consulta `prisma.contract` nem `prisma.contractInstallment` em nenhum momento. Ele opera exclusivamente sobre registros já existentes na tabela `Invoice` (`status: "PENDING"` ou `["PENDING", "OVERDUE"]`).
   - Parcelas `ContractInstallment` com status `SCHEDULED` só são convertidas em `Invoice` (e vinculadas via `invoiceItemId` com mudança para `BILLED`) mediante ação manual do administrador (`createInvoiceWithItemsAction` ou `issueImmediateInvoiceAction` em `app/actions/admin.ts`) ou autoatendimento do cliente no portal (`clientSelfIssueInvoiceAction` em `app/actions/portal.ts`). Da mesma forma, não existe nenhum job recorrente criando faturas mensais automáticas para contratos `ContractType.SUSTAINABILITY`.

3. **Cálculo de fuso horário (`America/Sao_Paulo` vs `UTC`) para as janelas `ABANDONED_3H`, `D-5`, `D0`, `D+1` e `D+3`:**
   - O cron roda às `11:00 UTC` (`08:00 BRT`).
   - `getBrasiliaDateParts(now)` obtém `{ year, month, day }` corretamente no fuso `America/Sao_Paulo` (com `month` 0-indexed).
   - Porém, `getBrasiliaDayRange(offsetDays, baseDate)` constrói:
     - `targetMidnightUtc = Date.UTC(year, month, day + offsetDays, 0, 0, 0, 0)`
     - `queryStart = new Date(targetMidnightUtc - 4 * 60 * 60 * 1000)` → **`20:00:00 UTC` do dia anterior (`17:00:00 BRT` do dia `offsetDays - 1`)**!
     - `queryEnd = new Date(targetMidnightUtc + 27 * 60 * 60 * 1000)` → **`03:00:00 UTC` do dia seguinte (`00:00:00 BRT` do dia `offsetDays + 1`)**!
   - Isso cria uma **janela de 31 horas** (das `17:00 BRT` da véspera até `00:00 BRT` do dia seguinte), gerando **sobreposição de 7 horas entre dias consecutivos**:
     - Qualquer fatura com `dueDate` entre `17:00 BRT` e `23:59 BRT` (ex.: criada via `new Date()` após as 17h BRT em `issueImmediateInvoiceAction` ou `clientSelfIssueInvoiceAction` quando `dueDateOption === "TODAY"` ou somando `N * 24h`) pertence simultaneamente à janela de dois dias seguidos. Por exemplo, uma fatura emitida às `18:00 BRT` de hoje com vencimento `+5 dias` às `18:00 BRT` entra em `range5D` já no dia `D-6` (se avaliado no dia anterior) ou entra em `rangeToday` no dia `D-1` às `08:00 BRT` (quando ainda falta 1 dia inteiro, pois `dueDate` está no intervalo `[17:00 BRT de D-1, 00:00 BRT de D+1]`).
     - Além disso, `range3DaysAgo` faz `dueDate: { lte: range3DaysAgo.queryEnd }`, ou seja, dispara para qualquer fatura vencida há `>= 3 dias` (incluindo faturas cujo `dueDate` é `17:00 BRT` de 2 dias antes? Não: `queryEnd` é `00:00 BRT` de 2 dias atrás, então `2 dias atrás` às `21:00 BRT` = `00:00 UTC` de 1 dia atrás não entra, mas `2 dias atrás` à `00:00 BRT` = `03:00 UTC` de 2 dias atrás não — entra `3 dias atrás` até `23:59:59 BRT`, ou seja, `02:59:59 UTC` de 2 dias atrás!).
   - **Bug crítico de colisão de coluna (`reminderSentAt`):**
     - A **BUSCA 0 (`ABANDONED_3H`)** filtra `reminderSentAt: null` (linha 155) e grava `reminderSentAt: new Date()` (linha 197).
     - A **BUSCA 1 (`UPCOMING_5D`)** também filtra `reminderSentAt: null` (linha 224) em vez de `reminder5DaysSent: false`!
     - Consequência: toda fatura que recebe o lembrete `ABANDONED_3H` (3h a 24h após criação) fica com `reminderSentAt != null`, **impedindo permanentemente** que o disparo de `UPCOMING_5D` (5 dias antes do vencimento) seja enviado para ela.

---

## 4. Integração InfinitePay: Checkout, Webhook e Baixa de Pagamentos

### 4.1. Código Completo de `lib/payment/infinitepay.ts`

```ts
export interface CreateCheckoutLinkParams {
  orderNsu: string;
  amountInCents?: number;
  items: Array<{
    description: string;
    price?: number; // Em centavos
    amount?: number; // Em reais
    quantity?: number;
  }>;
  customer?: {
    name: string;
    email: string;
    phone?: string;
  };
  redirectUrl?: string;
  webhookUrl?: string;
}

export async function createInfinitePayCheckoutLink(params: CreateCheckoutLinkParams) {
  const apiKey = process.env.INFINITEPAY_API_KEY;
  const handle = (process.env.INFINITEPAY_HANDLE || "mindsite").replace(/^\$/, "").trim();

  // Garante domínio de produção como base para callbacks externos
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://mindsite.com.br").replace(/\/$/, "");

  const redirectUrl =
    params.redirectUrl ||
    `${baseUrl}/portal/dashboard?payment=success&order_nsu=${encodeURIComponent(params.orderNsu)}`;
  const webhookUrl = params.webhookUrl || `${baseUrl}/api/webhooks/infinitepay`;

  const formattedItems = params.items.map((item) => ({
    quantity: item.quantity || 1,
    price:
      typeof item.price === "number"
        ? Math.round(Number(item.price))
        : Math.round(Number(item.amount || 0) * 100),
    description: item.description.trim(),
  }));

  const payload: Record<string, unknown> = {
    handle,
    order_nsu: params.orderNsu,
    items: formattedItems,
    redirect_url: redirectUrl,
    webhook_url: webhookUrl,
  };

  if (params.customer) {
    payload.customer = {
      name: params.customer.name,
      email: params.customer.email,
      phone_number: params.customer.phone || undefined,
    };
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (apiKey) {
      headers["X-Api-Key"] = apiKey;
    }

    const res = await fetch("https://api.checkout.infinitepay.io/links", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Falha InfinitePay (${res.status}): ${errBody}`);
    }

    const data = await res.json();
    return {
      success: true,
      url: data.url || data.payment_url,
      slug: data.slug || data.invoice_slug,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[InfinitePay Link Gen Error]:", message);
    return {
      success: false,
      error: message,
    };
  }
}
```

### 4.2. Código Completo de `app/api/webhooks/infinitepay/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import { revalidatePath } from "next/cache";

const resend = new Resend(process.env.RESEND_API_KEY);

interface WebhookPayload {
  event?: string;
  event_type?: string;
  type?: string;
  status?: string;
  order_nsu?: string;
  transaction_nsu?: string;
  transaction_id?: string;
  invoice_slug?: string;
  slug?: string;
  receipt_url?: string;
  paid_amount?: number;
  amount?: number;
  capture_method?: string;
  payment_method?: string;
  order_id?: string;
  invoice_number?: string;
  invoiceNumber?: string;
  id?: string;
  metadata?: {
    invoiceNumber?: string;
    orderNsu?: string;
    slug?: string;
    [key: string]: unknown;
  };
  data?: {
    order_nsu?: string;
    transaction_nsu?: string;
    transaction_id?: string;
    invoice_slug?: string;
    slug?: string;
    receipt_url?: string;
    amount?: number;
    paid_amount?: number;
    capture_method?: string;
    payment_method?: string;
    status?: string;
    id?: string;
    [key: string]: unknown;
  };
}

export async function POST(req: NextRequest) {
  const timestamp = new Date().toISOString();
  console.info(`[InfinitePay Webhook] [${timestamp}] Nova requisição recebida.`);

  try {
    let body: WebhookPayload;
    try {
      body = (await req.json()) as WebhookPayload;
    } catch {
      console.error(`[InfinitePay Webhook] [${timestamp}] Falha ao decodificar JSON do body.`);
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    // Telemetria bruta estruturada para auditoria nos Runtime Logs da Vercel
    console.info("[InfinitePay Webhook RAW Body]:", JSON.stringify(body));

    // 1. Filtragem de eventos preliminares ou não faturáveis
    const eventName = (body.event || body.event_type || body.type || "").toLowerCase();
    const ignoredEvents = ["payment.created", "charge.pending", "order.created", "invoice.created"];
    if (ignoredEvents.includes(eventName)) {
      console.info(`[InfinitePay Webhook] [${timestamp}] Evento preliminar ignorado: ${eventName}`);
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    // 2. Extração unificada e tolerante a falhas dos identificadores
    const orderNsu =
      body.order_nsu ||
      body.data?.order_nsu ||
      body.invoice_number ||
      body.invoiceNumber ||
      body.metadata?.invoiceNumber ||
      body.metadata?.orderNsu ||
      body.order_id;

    const slug =
      body.invoice_slug ||
      body.slug ||
      body.data?.invoice_slug ||
      body.data?.slug ||
      body.metadata?.slug;

    const transactionId =
      body.transaction_nsu ||
      body.data?.transaction_nsu ||
      body.transaction_id ||
      body.data?.transaction_id ||
      body.id ||
      body.data?.id;

    const receiptUrl =
      body.receipt_url ||
      body.data?.receipt_url ||
      null;

    const rawAmount =
      body.paid_amount ??
      body.amount ??
      body.data?.paid_amount ??
      body.data?.amount ??
      0;

    const captureMethod = (
      body.capture_method ||
      body.payment_method ||
      body.data?.capture_method ||
      body.data?.payment_method ||
      "pix"
    ).toLowerCase();

    // Validação de identificador mínimo para busca relacional
    if (!orderNsu && !slug && !transactionId) {
      console.warn(`[InfinitePay Webhook] [${timestamp}] Rejeitado: Nenhum identificador presente no payload.`);
      return NextResponse.json({ error: "Missing identifying parameters (order_nsu, slug, transaction_nsu)" }, { status: 400 });
    }

    // 3. Montagem da query relacional flexível no PostgreSQL
    const orConditions: Array<Record<string, unknown>> = [];

    if (orderNsu) {
      orConditions.push({ invoiceNumber: orderNsu });
      orConditions.push({ gatewayPaymentId: orderNsu });
      orConditions.push({ id: orderNsu });
    }

    if (slug) {
      orConditions.push({ gatewayInvoiceUrl: { contains: slug } });
    }

    if (transactionId) {
      orConditions.push({ gatewayPaymentId: transactionId });
    }

    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: orConditions,
      },
      include: {
        user: true,
        items: { include: { installment: true } },
      },
    });

    if (!invoice) {
      console.warn(
        `[InfinitePay Webhook] [${timestamp}] Fatura não localizada. Params buscados: orderNsu=${orderNsu}, slug=${slug}, transactionId=${transactionId}`
      );
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // 4. Idempotência: Se já foi baixada anteriormente, encerra com 200 OK imediato
    if (invoice.status === "PAID") {
      console.info(`[InfinitePay Webhook] [${timestamp}] Fatura #${invoice.invoiceNumber} já liquidada anteriormente.`);
      return NextResponse.json({ received: true, alreadyPaid: true }, { status: 200 });
    }

    const isPixPayment = captureMethod === "pix";

    // 5. Transação Atômica de Liquidação Financeira
    await prisma.$transaction([
      // A) Atualiza o status da Invoice para PAID
      prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          receiptUrl: receiptUrl || invoice.receiptUrl,
          paymentMethod: isPixPayment ? "PIX" : "CREDIT_CARD",
          gatewayPaymentId: transactionId || slug || invoice.gatewayPaymentId,
        },
      }),
      // B) Atualiza todas as parcelas de implantação vinculadas aos itens da fatura para PAID
      prisma.contractInstallment.updateMany({
        where: {
          invoiceItemId: { in: invoice.items.map((it) => it.id) },
        },
        data: { status: "PAID" },
      }),
    ]);

    // C) Incrementa o saldo quitado (paidAmount) nos contratos impactados
    for (const item of invoice.items) {
      if (item.installment?.contractId) {
        await prisma.contract.update({
          where: { id: item.installment.contractId },
          data: { paidAmount: { increment: item.amount } },
        });
      }
    }

    console.info(`[InfinitePay Webhook] [${timestamp}] Baixa atômica homologada para a fatura #${invoice.invoiceNumber}.`);

    // 6. Purga de cache do Next.js App Router para atualização instantânea da UI
    try {
      revalidatePath("/admin");
      revalidatePath("/admin/dashboard");
      revalidatePath("/portal");
      revalidatePath("/portal/dashboard");
      revalidatePath("/admin/clients");
    } catch (revalErr) {
      console.warn(`[InfinitePay Webhook] [${timestamp}] Aviso na revalidação de caminhos:`, revalErr);
    }

    // 7. Disparo do Recibo Fiscal / Transacional via Resend
    if (invoice.user?.email) {
      try {
        const valorExibicao =
          rawAmount > 0
            ? (rawAmount > 1000 ? rawAmount / 100 : rawAmount).toFixed(2).replace(".", ",")
            : Number(invoice.totalAmount).toFixed(2).replace(".", ",");

        await resend.emails.send({
          from: "MindSite Financeiro <financeiro@mindsite.com.br>",
          to: invoice.user.email,
          bcc: ["contato@mindsite.com.br", "financeiro@mindsite.com.br"],
          subject: `Confirmação de Pagamento — Fatura ${invoice.invoiceNumber}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: auto; padding: 28px; border: 1px solid #e5e5e5; border-radius: 4px; background-color: #ffffff;">
              <div style="margin-bottom: 20px;">
                <span style="display: inline-block; padding: 4px 10px; background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 4px; font-family: monospace; font-size: 11px; text-transform: uppercase; color: #10b981; font-weight: 700;">
                  [ PAGAMENTO CONFIRMADO ]
                </span>
              </div>
              <h2 style="color: #002bba; margin: 0 0 12px 0; font-size: 20px;">Pagamento Liquidado com Sucesso!</h2>
              <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Olá, <strong>${invoice.user.fullName || "Cliente"}</strong>.</p>
              <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Confirmamos o recebimento e a liquidação da sua fatura <strong>#${invoice.invoiceNumber}</strong>.</p>
              <div style="background-color: #f9f7f7; border: 1px solid #e5e5e5; border-radius: 4px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Valor Liquidado:</strong> R$ ${valorExibicao}</p>
                <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Método de Pagamento:</strong> ${isPixPayment ? "Pix" : "Cartão de Crédito"}</p>
                <p style="margin: 0; font-size: 13px; color: #0f0f0f;"><strong>Data e Hora:</strong> ${new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} às ${new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
              </div>
              ${
                receiptUrl
                  ? `<p style="margin: 24px 0;"><a href="${receiptUrl}" target="_blank" style="background:#002bba; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:4px; font-weight:700; font-size:13px; display:inline-block;">Acessar Comprovante Oficial ↗</a></p>`
                  : ""
              }
              <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
              <p style="font-size: 11px; color: #6b7280; margin: 0;">MindSite Agência Digital — CNPJ 19.725.535/0001-58 | Suporte: contato@mindsite.com.br</p>
            </div>
          `,
        });
        console.info(`[InfinitePay Webhook] [${timestamp}] Recibo fiscal enviado com sucesso para ${invoice.user.email}.`);
      } catch (mailErr: unknown) {
        console.error(`[InfinitePay Webhook] [${timestamp}] Erro ao enviar e-mail de confirmação:`, mailErr);
      }
    }

    return NextResponse.json({ success: true, invoiceNumber: invoice.invoiceNumber }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error(`[InfinitePay Webhook] [${timestamp}] Erro interno fatal:`, message);
    return NextResponse.json({ error: message, received: false }, { status: 500 });
  }
}
```

### 4.3. Reconciliação de Retorno em `app/portal/dashboard/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getClientDashboardData } from "@/app/actions/portal";
import PortalDashboardView from "./PortalDashboardView";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Área do Cliente | MindSite",
  description: "Gerencie chamados técnicos com SLA e faturas do seu projeto.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function ClientDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    const params = searchParams ? await searchParams : {};
    const isPaymentSuccess = params.payment === "success";

    const orderNsu =
      typeof params.order_nsu === "string"
        ? params.order_nsu
        : typeof params.orderNsu === "string"
        ? params.orderNsu
        : undefined;

    const transactionNsu =
      typeof params.transaction_nsu === "string"
        ? params.transaction_nsu
        : typeof params.transaction_id === "string"
        ? params.transaction_id
        : undefined;

    const slug = typeof params.slug === "string" ? params.slug : undefined;
    const receiptUrl =
      typeof params.receipt_url === "string" ? params.receipt_url : undefined;
    const captureMethod =
      typeof params.capture_method === "string"
        ? params.capture_method.toLowerCase()
        : "pix";

    if (isPaymentSuccess) {
      console.info("[Sync Settle] Retorno de pagamento detectado:", {
        orderNsu,
        slug,
        transactionNsu,
        userId: user?.id,
      });

      const orConditions: Array<Record<string, unknown>> = [];

      if (orderNsu) {
        orConditions.push({ invoiceNumber: orderNsu });
        orConditions.push({ gatewayPaymentId: orderNsu });
        orConditions.push({ id: orderNsu });
      }

      if (slug) {
        orConditions.push({ gatewayInvoiceUrl: { contains: slug } });
        orConditions.push({ gatewayPaymentId: slug });
      }

      if (transactionNsu) {
        orConditions.push({ gatewayPaymentId: transactionNsu });
      }

      // 1. Tenta localizar pelos identificadores específicos retornados
      let invoice =
        orConditions.length > 0
          ? await prisma.invoice.findFirst({
              where: { OR: orConditions },
              include: { items: { include: { installment: true } } },
            })
          : null;

      // 2. Fallback de Segurança por Sessão: Se os identificadores da URL divergirem,
      // busca a fatura em aberto (PENDING ou OVERDUE) mais recente do próprio usuário logado
      if (!invoice && user?.id) {
        console.warn(
          "[Sync Settle] Identificador direto não coincidiu. Ativando fallback de fatura em aberto do usuário autenticado."
        );
        invoice = await prisma.invoice.findFirst({
          where: {
            userId: user.id,
            status: { in: ["PENDING", "OVERDUE"] },
          },
          orderBy: { createdAt: "desc" },
          include: { items: { include: { installment: true } } },
        });
      }

      // 3. Executa a liquidação atômica no PostgreSQL via Prisma
      if (invoice && invoice.status !== "PAID") {
        await prisma.$transaction([
          prisma.invoice.update({
            where: { id: invoice.id },
            data: {
              status: "PAID",
              paidAt: new Date(),
              receiptUrl: receiptUrl || invoice.receiptUrl,
              paymentMethod: captureMethod === "pix" ? "PIX" : "CREDIT_CARD",
              gatewayPaymentId:
                transactionNsu || orderNsu || slug || invoice.gatewayPaymentId,
            },
          }),
          prisma.contractInstallment.updateMany({
            where: {
              invoiceItemId: { in: invoice.items.map((it) => it.id) },
            },
            data: { status: "PAID" },
          }),
        ]);

        for (const item of invoice.items) {
          if (item.installment?.contractId) {
            await prisma.contract.update({
              where: { id: item.installment.contractId },
              data: { paidAmount: { increment: item.amount } },
            });
          }
        }

        console.info(
          `[Sync Settle Success] Fatura #${invoice.invoiceNumber} liquidada com sucesso!`
        );

        // Invalida o cache do App Router para renderizar os dados atualizados imediatamente
        revalidatePath("/portal/dashboard");
      }
    }
  } catch (reconcileError: unknown) {
    console.error("[Sync Settle Error]:", reconcileError);
  }

  let data;
  try {
    data = await getClientDashboardData();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Erro ao carregar área do cliente:", message);
    redirect("/login");
  }

  return <PortalDashboardView data={data} isFirstLogin={data.isFirstLogin} />;
}
```

### 4.4. Actions Financeiras em `app/actions/portal.ts`, `app/actions/admin.ts`, `app/actions/adminClients.ts` e `app/actions/finance.ts`

#### `app/actions/portal.ts` — Autoemissão de Fatura pelo Cliente (`clientSelfIssueInvoiceAction` e `generateConsolidatedPaymentAction`, linhas 757–986)

```ts
export async function clientSelfIssueInvoiceAction(payload: {
  selectedInstallmentIds: string[];
  includeSustainability?: boolean;
  includeCurrentInvoice?: boolean;
  paymentMethod?: "PIX" | "BOLETO" | "CREDIT_CARD";
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const [client, sustContract] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        invoices: {
          where: { status: "PENDING" },
          take: 10,
          select: {
            id: true,
            invoiceNumber: true,
            totalAmount: true,
            dueDate: true,
          },
        },
        projects: {
          select: {
            name: true,
            contracts: {
              select: {
                installments: {
                  where: { id: { in: payload.selectedInstallmentIds }, status: "SCHEDULED" },
                  select: {
                    id: true,
                    installmentNumber: true,
                    amount: true,
                    scheduledDate: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.contract.findFirst({
      where: {
        userId: user.id,
        contractType: "SUSTAINABILITY",
        status: "ACTIVE",
      },
      select: {
        id: true,
        title: true,
        totalAmount: true,
      },
    }),
  ]);

  if (!client) {
    return { success: false, error: "Cliente não encontrado." };
  }

  let totalAmount = 0;
  const itemsToBill: Array<{ description: string; amount: number; installmentId?: string }> = [];
  const selectedInstallmentsList: Array<{ id: string; amount: number; scheduledDate: Date }> = [];

  // 1. Inclui fatura corrente se solicitado
  if (payload.includeCurrentInvoice && client.invoices[0]) {
    totalAmount += Number(client.invoices[0].totalAmount);
    itemsToBill.push({
      description: `Fatura Vigente (${client.invoices[0].invoiceNumber})`,
      amount: Number(client.invoices[0].totalAmount),
    });
  }

  // 2. Inclui mensalidade de sustentação do mês vigente se selecionado
  if (payload.includeSustainability && sustContract && Number(sustContract.totalAmount) > 0) {
    const sustAmount = Number(sustContract.totalAmount);
    totalAmount += sustAmount;
    const now = new Date();
    itemsToBill.push({
      description: `${sustContract.title || "Sustentação Mensal"} (${now.toLocaleDateString("pt-BR", { month: "2-digit", year: "numeric" })})`,
      amount: sustAmount,
    });
  }

  // 3. Soma as parcelas SCHEDULED selecionadas pelo cliente
  client.projects.forEach((proj) => {
    proj.contracts.forEach((cont) => {
      cont.installments.forEach((inst) => {
        const val = Number(inst.amount);
        totalAmount += val;
        itemsToBill.push({
          description: `${inst.description || `Parcela ${inst.installmentNumber}`} (${proj.name})`,
          amount: val,
          installmentId: inst.id,
        });
        selectedInstallmentsList.push({
          id: inst.id,
          amount: val,
          scheduledDate: inst.scheduledDate,
        });
      });
    });
  });

  if (totalAmount <= 0) {
    return { success: false, error: "Nenhum item selecionado para emissão da fatura." };
  }

  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

  // Herança Obrigatória de Vencimento: A Invoice gerada para uma parcela de contrato
  // DEVE herdar a data acordada da parcela mais antiga, ou hoje se apenas sustentação
  let dueDate = new Date();
  if (selectedInstallmentsList.length > 0) {
    selectedInstallmentsList.sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
    dueDate = selectedInstallmentsList[0].scheduledDate;
  } else if (payload.includeCurrentInvoice && client.invoices[0]) {
    dueDate = client.invoices[0].dueDate;
  }

  const isOverdue = isDateStrictlyOverdue(dueDate);
  const initialStatus: InvoiceStatus = isOverdue ? "OVERDUE" : "PENDING";

  // 4. Comunica com a InfinitePay para gerar o link oficial de checkout
  const checkoutRes = await createInfinitePayCheckoutLink({
    orderNsu: invoiceNumber,
    amountInCents: Math.round(totalAmount * 100),
    items: itemsToBill.map((item) => ({
      description: item.description,
      price: Math.round(item.amount * 100),
      quantity: 1,
    })),
    customer: {
      name: client.fullName || "Cliente",
      email: client.email,
      phone: client.phone || undefined,
    },
  });

  const checkoutUrl =
    checkoutRes.success && checkoutRes.url
      ? checkoutRes.url
      : `https://pay.infinitepay.io/checkout/${invoiceNumber}`;

  // 5. Salva a fatura no Prisma e vincula as parcelas dentro de uma transação resiliente
  const invoice = await prisma.$transaction(
    async (tx) => {
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          dueDate,
          totalAmount: Number(totalAmount),
          status: initialStatus,
          paymentMethod: payload.paymentMethod === "BOLETO" ? "BOLETO" : "PIX",
          gatewayPaymentId: checkoutRes.slug || invoiceNumber,
          gatewayInvoiceUrl: checkoutUrl,
          userId: client.id,
          items: {
            create: itemsToBill.map((item) => ({
              description: item.description,
              amount: Number(item.amount),
            })),
          },
        },
        select: {
          id: true,
          invoiceNumber: true,
          gatewayInvoiceUrl: true,
          pixQrCode: true,
          pixCopyPaste: true,
          items: {
            select: {
              id: true,
            },
          },
        },
      });

      for (let i = 0; i < itemsToBill.length; i++) {
        const item = itemsToBill[i];
        if (item.installmentId && createdInvoice.items[i]) {
          await tx.contractInstallment.update({
            where: { id: item.installmentId },
            data: {
              status: "BILLED",
              invoiceItemId: createdInvoice.items[i].id,
            },
          });
        }
      }

      return createdInvoice;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  revalidatePath("/portal/dashboard");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/clients");
  return {
    success: true,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    orderNsu: invoice.invoiceNumber,
    checkoutUrl: invoice.gatewayInvoiceUrl,
    pixQrCode: invoice.pixQrCode,
    pixCopyPaste: invoice.pixCopyPaste,
  };
}

export async function generateConsolidatedPaymentAction(payload: {
  includeCurrentInvoice: boolean;
  selectedInstallmentIds: string[];
  includeSustainability?: boolean;
  paymentMethod: "PIX" | "BOLETO";
}) {
  return clientSelfIssueInvoiceAction(payload);
}
```

#### `app/actions/admin.ts` — Emissão de Faturas e Baixa no Painel Admin (linhas 1053–1332 e 1388–1394)

```ts
// Criação atômica de fatura com múltiplos itens discriminados (prisma.$transaction)
type CreateInvoiceInput = {
  userId: string;
  dueDate: string;
  items: Array<{
    description: string;
    amount: number;
    installmentId?: string;
  }>;
  pixCopyPaste?: string;
  pixQrCode?: string;
  gatewayInvoiceUrl?: string;
};

export async function createInvoiceWithItemsAction(input: CreateInvoiceInput) {
  await assertAdmin();

  if (!input.userId || !input.items || input.items.length === 0) {
    return { success: false, error: "Cliente e ao menos um item de fatura são obrigatórios." };
  }

  const totalAmount = input.items.reduce((sum, item) => sum + Number(item.amount), 0);
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const linkedInstIds = input.items.map((it) => it.installmentId).filter(Boolean) as string[];
    let invoiceDueDate = parseLocalDate(input.dueDate);
    if (linkedInstIds.length > 0) {
      const linkedInst = await prisma.contractInstallment.findMany({
        where: { id: { in: linkedInstIds } },
        orderBy: { scheduledDate: "asc" },
      });
      if (linkedInst.length > 0) {
        invoiceDueDate = new Date(linkedInst[0].scheduledDate);
      }
    }

    const isOverdue = isDateStrictlyOverdue(invoiceDueDate);
    const initialStatus: InvoiceStatus = isOverdue ? "OVERDUE" : "PENDING";

    const invoice = await prisma.$transaction(async (tx) => {
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          dueDate: invoiceDueDate,
          totalAmount,
          status: initialStatus,
          pixCopyPaste: input.pixCopyPaste || null,
          pixQrCode: input.pixQrCode || null,
          gatewayInvoiceUrl: input.gatewayInvoiceUrl || null,
          userId: input.userId,
          items: {
            create: input.items.map((it) => ({
              description: it.description,
              amount: it.amount,
            })),
          },
        },
        select: {
          id: true,
          invoiceNumber: true,
          items: {
            select: {
              id: true,
            },
          },
        },
      });

      // Se houver vínculos com parcelas de contrato agendadas, atualiza status para BILLED e vincula invoiceItemId em paralelo
      await Promise.all(
        input.items.map((item, idx) => {
          if (item.installmentId && createdInvoice.items[idx]) {
            return tx.contractInstallment.update({
              where: { id: item.installmentId },
              data: {
                status: "BILLED",
                invoiceItemId: createdInvoice.items[idx].id,
              },
            });
          }
          return Promise.resolve();
        })
      );

      return createdInvoice;
    });

    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");
    return { success: true, invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao gerar fatura consolidada.";
    console.error("Erro na transação de fatura:", message);
    return { success: false, error: message };
  }
}

interface IssueInvoiceItemInput {
  description: string;
  amount: number;
  installmentId?: string;
}

export async function issueImmediateInvoiceAction(data: {
  userId: string;
  description?: string;
  amount?: number;
  installmentId?: string;
  items?: IssueInvoiceItemInput[];
  dueDateOption?: "TODAY" | "24H" | "3D" | "5D" | string | number;
  dueDateDays?: number;
}) {
  await assertAdmin();

  const items: IssueInvoiceItemInput[] =
    data.items && data.items.length > 0
      ? data.items
      : [
        {
          description: data.description || "Fatura Avulsa",
          amount: data.amount || 0,
          installmentId: data.installmentId,
        },
      ];

  const totalAmount = items.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  if (!data.userId || totalAmount <= 0) {
    return { success: false, error: "A fatura precisa de itens válidos com valor total maior que zero." };
  }

  const client = await prisma.user.findUnique({
    where: { id: data.userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
    },
  });

  if (!client) {
    return { success: false, error: "Cliente não localizado." };
  }

  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

  const installmentIds = items
    .map((it) => it.installmentId)
    .filter(Boolean) as string[];

  let dueDate = new Date();
  if (installmentIds.length > 0) {
    const linkedInstallments = await prisma.contractInstallment.findMany({
      where: { id: { in: installmentIds } },
      orderBy: { scheduledDate: "asc" },
    });
    if (linkedInstallments.length > 0) {
      dueDate = new Date(linkedInstallments[0].scheduledDate);
    }
  } else {
    if (data.dueDateOption === "TODAY") {
      dueDate = new Date();
    } else if (data.dueDateOption === "24H" || data.dueDateOption === "1") {
      dueDate = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000);
    } else if (data.dueDateOption === "3D" || data.dueDateOption === "3") {
      dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    } else if (data.dueDateOption === "5D" || data.dueDateOption === "5") {
      dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    } else {
      const days = typeof data.dueDateOption === "number" ? data.dueDateOption : (data.dueDateDays || 3);
      dueDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }
  }

  const isOverdue = isDateStrictlyOverdue(dueDate);
  const initialStatus: InvoiceStatus = isOverdue ? "OVERDUE" : "PENDING";

  // 1. Gera link oficial na InfinitePay
  const checkoutRes = await createInfinitePayCheckoutLink({
    orderNsu: invoiceNumber,
    amountInCents: Math.round(totalAmount * 100),
    items: items.map((it) => ({
      description: it.description.trim(),
      price: Math.round(it.amount * 100),
      quantity: 1,
    })),
    customer: {
      name: client.fullName || "Cliente",
      email: client.email,
      phone: client.phone || undefined,
    },
  });

  const checkoutUrl =
    checkoutRes.success && checkoutRes.url
      ? checkoutRes.url
      : `https://pay.infinitepay.io/checkout/${invoiceNumber}`;

  // 2. Salva a fatura no Prisma com múltiplos itens
  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      dueDate,
      totalAmount,
      status: initialStatus,
      gatewayPaymentId: checkoutRes.slug || invoiceNumber,
      gatewayInvoiceUrl: checkoutUrl,
      userId: client.id,
      items: {
        create: items.map((it) => ({
          description: it.description.trim(),
          amount: it.amount,
        })),
      },
    },
    select: {
      id: true,
      items: {
        select: {
          id: true,
        },
      },
    },
  });

  // Vincula as parcelas agendadas aos respectivos invoice items em paralelo
  await Promise.all(
    items.map((it, idx) => {
      if (it.installmentId && invoice.items[idx]) {
        return prisma.contractInstallment.update({
          where: { id: it.installmentId },
          data: {
            status: "BILLED",
            invoiceItemId: invoice.items[idx].id,
          },
        });
      }
      return Promise.resolve();
    })
  );

  // 3. Dispara e-mail profissional via Resend usando o template estilizado
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const emailHtml = renderInvoiceEmailHtml({
      clientName: client.fullName || "Cliente",
      invoiceNumber,
      totalAmount,
      dueDate: dueDate.toLocaleDateString("pt-BR"),
      items: items.map((it) => ({
        description: it.description.trim(),
        amount: it.amount,
      })),
      paymentUrl: checkoutUrl,
    });

    await resend.emails.send({
      from: "MindSite Financeiro <financeiro@mindsite.com.br>",
      to: client.email,
      subject: `Nova Fatura Disponível: #${invoiceNumber} (R$ ${totalAmount.toFixed(2).replace(".", ",")})`,
      html: emailHtml,
    });
  } catch (emailErr: unknown) {
    const message = emailErr instanceof Error ? emailErr.message : "Erro desconhecido";
    console.error("Falha ao disparar e-mail da fatura imediata:", message);
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/clients");
  revalidatePath("/portal/dashboard");

  return {
    success: true,
    invoiceNumber,
    checkoutUrl,
    message: "Fatura emitida e enviada por e-mail com sucesso!",
  };
}
```
```ts
// Aliases em app/actions/admin.ts (linhas 1388-1394)
export async function settleInstallmentManuallyAction(installmentId: string) {
  return settleAction(installmentId);
}

export async function markInstallmentPaidAction(installmentId: string) {
  return settleAction(installmentId);
}
```

#### `app/actions/adminClients.ts` — Baixa Manual e Edição de Vencimentos (linhas 614–688 e 875–1054)

```ts
// 6. Baixa Manual de Parcela
export async function settleInstallmentManuallyAction(installmentId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const role = user.app_metadata?.role || user.user_metadata?.role;
  const isDanilo = user.email === "contato@mindsite.com.br";

  if (!isDanilo && role !== "ADMIN") {
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser || dbUser.role !== "ADMIN") {
      return { success: false, error: "Acesso não autorizado." };
    }
  }

  try {
    const installment = await prisma.contractInstallment.findUnique({
      where: { id: installmentId },
      include: { contract: true },
    });

    if (!installment) {
      return { success: false, error: "Parcela não encontrada." };
    }

    await prisma.$transaction(async (tx) => {
      // 1. Atualizar a parcela
      await tx.contractInstallment.update({
        where: { id: installmentId },
        data: { status: "PAID" },
      });

      // 2. Incrementar o saldo pago no contrato
      await tx.contract.update({
        where: { id: installment.contractId },
        data: { paidAmount: { increment: installment.amount } },
      });

      // 3. Localizar a Invoice correspondente via invoiceItemId
      if (installment.invoiceItemId) {
        const invItem = await tx.invoiceItem.findUnique({
          where: { id: installment.invoiceItemId },
        });

        if (invItem?.invoiceId) {
          await tx.invoice.update({
            where: { id: invItem.invoiceId },
            data: {
              status: "PAID",
              paidAt: new Date(),
            },
          });
        }
      }
    });

    revalidatePath("/admin");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    revalidatePath("/portal/dashboard");
    return { success: true, message: "Parcela baixada com sucesso!" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { success: false, error: message };
  }
}

// Alias para padronização de nomenclatura
export async function markInstallmentPaidAction(installmentId: string) {
  return settleInstallmentManuallyAction(installmentId);
}
```

#### `app/actions/finance.ts` (completo)

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { MonthlyRealizedRevenue, RevenueAnalyticsResult } from "./finance.types";

/**
 * Validação de acesso restrito a administradores.
 */
async function assertAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Não autenticado.");
  }

  const role = user.app_metadata?.role || user.user_metadata?.role;
  const isDanilo = user.email === "contato@mindsite.com.br";

  if (!isDanilo && role !== "ADMIN") {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });
    if (!dbUser || dbUser.role !== "ADMIN") {
      throw new Error("Acesso não autorizado.");
    }
  }

  return user;
}

/**
 * Utilitário para extrair ano, mês (0..11) e dia segundo o fuso America/Sao_Paulo
 */
function getSaoPauloDate(d: Date): { year: number; month: number; day: number } {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = formatter.formatToParts(d);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }
  return {
    year: parseInt(partMap.year, 10),
    month: parseInt(partMap.month, 10) - 1,
    day: parseInt(partMap.day, 10),
  };
}

/**
 * Função interna de agregação da receita realizada e projetada nos últimos 12 meses.
 * Aceita dados pré-carregados (zero queries extras) ou executa apenas 2 queries cirúrgicas (1 por tabela).
 */
export async function calculateRevenueAnalytics(prefetched?: {
  invoices: Array<{
    id: string;
    totalAmount: number | { toNumber?: () => number } | string;
    status: string;
    paidAt: Date | null;
    dueDate: Date;
  }>;
  unbilledInstallments: Array<{
    id: string;
    amount: number | { toNumber?: () => number } | string;
    status: string;
    scheduledDate: Date;
    updatedAt?: Date;
  }>;
}): Promise<{
  monthlyStats: MonthlyRealizedRevenue[];
  totalRealized: number;
  averageMonthlyRealized: number;
  totalCount: number;
}> {
  const shortMonths = [
    "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
    "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"
  ];
  const nowSP = getSaoPauloDate(new Date());

  // Constrói os 12 meses (de -11 até 0 = mês atual)
  const monthsList: Array<{
    year: number;
    month: number;
    key: string;
    monthLabel: string;
  }> = [];

  for (let offset = -11; offset <= 0; offset++) {
    let targetYear = nowSP.year;
    let targetMonth = nowSP.month + offset;
    while (targetMonth < 0) {
      targetMonth += 12;
      targetYear -= 1;
    }
    while (targetMonth > 11) {
      targetMonth -= 12;
      targetYear += 1;
    }
    const key = `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}`;
    const monthLabel = `${shortMonths[targetMonth]}/${targetYear.toString().slice(-2)}`;
    monthsList.push({ year: targetYear, month: targetMonth, key, monthLabel });
  }

  // Data de corte inicial para a consulta no banco
  const startWindowDate = new Date(Date.UTC(monthsList[0].year, monthsList[0].month - 1, 1));

  // Se os dados já foram carregados pelo caller (ex: getAdminDashboardData), reutiliza sem abrir novas conexões;
  // caso contrário, executa 1 query em invoice e 1 em contractInstallment com fallback granular
  const [windowInvoices, windowInstallments] = prefetched
    ? [prefetched.invoices, prefetched.unbilledInstallments]
    : await Promise.all([
        prisma.invoice
          .findMany({
            where: {
              OR: [
                { status: "PAID", paidAt: { not: null, gte: startWindowDate } },
                { status: { notIn: ["CANCELLED", "DRAFT"] }, dueDate: { gte: startWindowDate } },
              ],
            },
            select: {
              id: true,
              totalAmount: true,
              status: true,
              paidAt: true,
              dueDate: true,
            },
          })
          .catch((err) => {
            console.error("Erro ao consultar faturas em calculateRevenueAnalytics:", err);
            return [];
          }),
        prisma.contractInstallment
          .findMany({
            where: {
              status: { not: "CANCELLED" },
              invoiceItemId: null,
              OR: [
                { updatedAt: { gte: startWindowDate } },
                { scheduledDate: { gte: startWindowDate } },
              ],
            },
            select: {
              id: true,
              amount: true,
              status: true,
              scheduledDate: true,
              updatedAt: true,
            },
          })
          .catch((err) => {
            console.error("Erro ao consultar parcelas em calculateRevenueAnalytics:", err);
            return [];
          }),
      ]);

  const paidInvoices = windowInvoices.filter(
    (inv) => inv.status === "PAID" && inv.paidAt && inv.paidAt >= startWindowDate
  );
  const projectedInvoices = windowInvoices.filter(
    (inv) => inv.status !== "CANCELLED" && inv.status !== "DRAFT" && inv.dueDate >= startWindowDate
  );
  const paidInstallments = windowInstallments.filter((inst) => inst.status === "PAID");
  const projectedInstallments = windowInstallments.filter(
    (inst) => inst.status !== "CANCELLED" && inst.scheduledDate >= startWindowDate
  );

  // Agrupamento temporal pelos 12 meses
  const monthlyStats: MonthlyRealizedRevenue[] = monthsList.map((slot) => {
    let realizedAmount = 0;
    let count = 0;
    let projectedAmount = 0;

    for (const inv of paidInvoices) {
      if (inv.paidAt) {
        const sp = getSaoPauloDate(inv.paidAt);
        if (sp.year === slot.year && sp.month === slot.month) {
          realizedAmount += Number(inv.totalAmount);
          count += 1;
        }
      }
    }

    for (const inst of paidInstallments) {
      const pDate = inst.updatedAt || inst.scheduledDate;
      const sp = getSaoPauloDate(pDate);
      if (sp.year === slot.year && sp.month === slot.month) {
        realizedAmount += Number(inst.amount);
        count += 1;
      }
    }

    for (const inv of projectedInvoices) {
      const sp = getSaoPauloDate(inv.dueDate);
      if (sp.year === slot.year && sp.month === slot.month) {
        projectedAmount += Number(inv.totalAmount);
      }
    }

    for (const inst of projectedInstallments) {
      const sp = getSaoPauloDate(inst.scheduledDate);
      if (sp.year === slot.year && sp.month === slot.month) {
        projectedAmount += Number(inst.amount);
      }
    }

    return {
      monthLabel: slot.monthLabel,
      realizedAmount: Number(realizedAmount.toFixed(2)),
      projectedAmount: Number(projectedAmount.toFixed(2)),
      count,
    };
  });

  const totalRealized = Number(
    monthlyStats.reduce((acc, m) => acc + m.realizedAmount, 0).toFixed(2)
  );
  const averageMonthlyRealized = Number(
    (totalRealized / (monthlyStats.length || 1)).toFixed(2)
  );
  const totalCount = monthlyStats.reduce((acc, m) => acc + m.count, 0);

  return {
    monthlyStats,
    totalRealized,
    averageMonthlyRealized,
    totalCount,
  };
}

/**
 * Server Action pública para buscar os dados de receita realizada
 */
export async function getRevenueAnalyticsAction(): Promise<RevenueAnalyticsResult> {
  try {
    await assertAdminUser();
    const result = await calculateRevenueAnalytics();

    return {
      success: true,
      data: result.monthlyStats,
      totalRealized: result.totalRealized,
      averageMonthlyRealized: result.averageMonthlyRealized,
      totalCount: result.totalCount,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return {
      success: false,
      data: [],
      totalRealized: 0,
      averageMonthlyRealized: 0,
      totalCount: 0,
      error: message,
    };
  }
}
```

### 4.5. Análise Crítica Específica — InfinitePay, Webhook e Baixa

1. **Campos esperados no `body` do webhook e comportamento com payloads diferentes ou eventos de teste:**
   - **Eventos ignorados:** apenas `event || event_type || type` (em lowercase) igual a `"payment.created"`, `"charge.pending"`, `"order.created"` ou `"invoice.created"`.
   - **Ausência crítica de checagem de status e assinatura:** O webhook **não valida nenhuma assinatura HMAC / segredo** e **não verifica** `body.status` ou `body.data?.status` nem se o evento é realmente de aprovação (`paid`, `approved`, `captured`). Qualquer POST com JSON válido que não esteja na lista de 4 eventos ignorados e que contenha um identificador correspondente (mesmo um evento de `payment.failed`, `payment.refunded`, `chargeback` ou um webhook de teste com `order_nsu` de uma fatura real) **liquidará a fatura como `PAID`**.
   - **Identificadores lidos:**
     - `orderNsu`: `body.order_nsu || body.data?.order_nsu || body.invoice_number || body.invoiceNumber || body.metadata?.invoiceNumber || body.metadata?.orderNsu || body.order_id`
     - `slug`: `body.invoice_slug || body.slug || body.data?.invoice_slug || body.data?.slug || body.metadata?.slug`
     - `transactionId`: `body.transaction_nsu || body.data?.transaction_nsu || body.transaction_id || body.data?.transaction_id || body.id || body.data?.id`
   - Se **nenhum** desses 3 campos estiver presente (ex.: payload de ping/teste vazio da InfinitePay), retorna **HTTP 400** (`Missing identifying parameters`). Se trouxer identificadores fictícios de teste, retorna **HTTP 404** (`Invoice not found`).
   - **Valores e método:** `capture_method || payment_method` tem fallback para `"pix"`, e `isPixPayment = captureMethod === "pix"`. Qualquer método diferente de `"pix"` (ex.: `"boleto"`, `"debit_card"`, `"unknown"`) cai no ternário como `"CREDIT_CARD"`. `paid_amount` / `amount` não é comparado com `invoice.totalAmount` (não há proteção contra pagamento parcial ou adulterado) e na formatação do recibo (`rawAmount > 1000 ? rawAmount / 100 : rawAmount`) valores em centavos `<= 1000` (ex.: R$ 5,00 = `500`) são exibidos erroneamente como R$ 500,00.

2. **Localização de `Invoice` e `ContractInstallment` e possibilidade de falha silenciosa:**
   - **Localização da `Invoice`:** busca `prisma.invoice.findFirst({ where: { OR: orConditions } })`, onde:
     - Se `orderNsu` existir: `{ invoiceNumber: orderNsu }`, `{ gatewayPaymentId: orderNsu }`, `{ id: orderNsu }`.
     - Se `slug` existir: `{ gatewayInvoiceUrl: { contains: slug } }` (observação: no webhook **não** há `{ gatewayPaymentId: slug }`, embora `portal.ts` e `admin.ts` salvem `gatewayPaymentId: checkoutRes.slug || invoiceNumber`!).
     - Se `transactionId` existir: `{ gatewayPaymentId: transactionId }`.
   - **Localização e baixa da `ContractInstallment`:** executa `prisma.contractInstallment.updateMany({ where: { invoiceItemId: { in: invoice.items.map((it) => it.id) } }, data: { status: "PAID" } })`, e depois percorre `invoice.items` incrementando `Contract.paidAmount` se `item.installment?.contractId` existir.
   - **Possibilidade real de falha silenciosa:**
     - Se a fatura foi gerada **sem vincular `installmentId`** (por exemplo: emissão avulsa no admin com descrição livre, criação em `createInvoiceWithItemsAction` sem `installmentId`, ou quando o cliente usa `includeCurrentInvoice: true` em `clientSelfIssueInvoiceAction` criando uma **nova** fatura consolidada `"Fatura Vigente (INV-XXXX)"`), a `Invoice` nova passa para `PAID`, mas:
       1. Parcelas não vinculadas via `ContractInstallment.invoiceItemId` permanecem silenciosamente em `SCHEDULED` ou `BILLED` e **`Contract.paidAmount` não é incrementado**;
       2. A fatura anterior referenciada no item `"Fatura Vigente (...)"` permanece `PENDING`/`OVERDUE` no banco!
     - Além disso, o loop `prisma.contract.update({ paidAmount: { increment: item.amount } })` está **fora** do `prisma.$transaction([...])`, criando risco de inconsistência parcial entre `Invoice`/`ContractInstallment` e `Contract.paidAmount`.
     - **Vulnerabilidade na reconciliação de retorno (`app/portal/dashboard/page.tsx`):** acessar `/portal/dashboard?payment=success` (mesmo manualmente na barra de endereços, sem ter pago nada) aciona a baixa atômica no banco para a fatura correspondente aos query params **ou, via fallback de sessão (linhas 88–100), para a fatura `PENDING`/`OVERDUE` mais recente do usuário logado**, sem nenhuma consulta à API da InfinitePay para confirmar liquidação real. Também invoca `revalidatePath("/portal/dashboard")` durante a renderização de um Server Component (linha 138).

3. **Atualização do status e auditoria/log de payloads no webhook:**
   - O status é atualizado atomicamente em `prisma.$transaction` (`Invoice.status = "PAID"`, `paidAt = new Date()`, `receiptUrl`, `paymentMethod`, `gatewayPaymentId` e `ContractInstallment.status = "PAID"`), seguido pelo incremento de `Contract.paidAmount` fora da transação e `revalidatePath` em 5 rotas.
   - **Não existe nenhuma tabela ou registro de auditoria no banco para payloads de webhook.** O model `AuditLog` (`audit_logs`) só é gravado em `app/actions/portal.ts` (`PROFILE_EDIT` e `PASSWORD_CHANGE`). O webhook da InfinitePay registra o JSON bruto apenas em `console.info("[InfinitePay Webhook RAW Body]:", JSON.stringify(body))` (logs efêmeros de runtime da Vercel).

---

## 5. Mecânica de Chamados (Tickets), SLA e Storage Privado

### 5.1. Código Completo de `app/actions/tickets.ts`

```ts
"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { reopenTicketSchema, resolveTicketSchema } from "./tickets.schema";
import { sendTicketNotificationEmail } from "@/lib/mail/ticketNotificationTemplate";

const PRIVATE_BUCKET = "ticket-attachments";

async function ensureBucketExists() {
  try {
    await supabaseAdmin.storage.createBucket(PRIVATE_BUCKET, { public: false });
  } catch {
    // Bucket já existe
  }
}

/**
 * Adicionar Resposta / Comentário em um Chamado Técnico com suporte a múltiplos anexos
 */
export async function addTicketReplyAction(formData: FormData) {
  try {
    const ticketId = formData.get("ticketId") as string;
    const message = ((formData.get("message") as string) || "").trim();

    if (!ticketId) {
      return { success: false, error: "ID do chamado não fornecido." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Usuário não autenticado." };
    }

    // Buscar chamado e dados do usuário/projeto
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        user: true,
        project: true,
      },
    });

    if (!ticket) {
      return { success: false, error: "Chamado técnico não encontrado." };
    }

    const isAdmin =
      user.app_metadata?.role === "ADMIN" ||
      user.user_metadata?.role === "ADMIN" ||
      user.email === "contato@mindsite.com.br";

    if (!isAdmin && ticket.userId !== user.id) {
      return { success: false, error: "Acesso não autorizado a este chamado." };
    }

    // Processar múltiplos anexos enviados no FormData
    await ensureBucketExists();
    const rawFiles = formData.getAll("files");
    const attachmentPaths: string[] = [];

    for (const item of rawFiles) {
      if (item instanceof File && item.size > 0) {
        const cleanName = item.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(7)}_${cleanName}`;
        const storagePath = `tickets/${ticketId}/replies/${uniqueName}`;

        const buffer = Buffer.from(await item.arrayBuffer());
        const { error: uploadError } = await supabaseAdmin.storage
          .from(PRIVATE_BUCKET)
          .upload(storagePath, buffer, {
            contentType: item.type || "application/octet-stream",
            upsert: true,
          });

        if (uploadError) {
          console.error("Erro no upload do anexo da resposta:", uploadError);
        } else {
          attachmentPaths.push(storagePath);
          // Grava também na tabela de anexos gerais do ticket para consistência
          try {
            await prisma.ticketAttachment.create({
              data: {
                fileName: item.name,
                fileUrl: storagePath,
                fileSize: item.size,
                mimeType: item.type || "application/octet-stream",
                ticketId,
              },
            });
          } catch (attErr) {
            console.warn("Erro ao registrar TicketAttachment:", attErr);
          }
        }
      }
    }

    if (!message && attachmentPaths.length === 0) {
      return { success: false, error: "A mensagem ou pelo menos um anexo deve ser fornecido." };
    }

    const authorName = isAdmin
      ? "MindSite Tech Support"
      : user.user_metadata?.full_name || ticket.user.fullName || "Cliente";

    const comment = await prisma.ticketComment.create({
      data: {
        message: message || (attachmentPaths.length > 0 ? "📎 Anexo(s) enviado(s)." : ""),
        authorName,
        isAdmin,
        attachments: attachmentPaths,
        ticketId,
      },
    });

    // Se o chamado estiver em WAITING_CLIENT e for o cliente respondendo, atualiza status para IN_PROGRESS
    if (!isAdmin && ticket.status === "WAITING_CLIENT") {
      let pausedSeconds = 0;
      if (ticket.slaPausedAt) {
        pausedSeconds = Math.max(0, Math.floor((Date.now() - new Date(ticket.slaPausedAt).getTime()) / 1000));
      }
      const newDueAt = new Date(new Date(ticket.slaDueAt).getTime() + pausedSeconds * 1000);

      await prisma.ticket.update({
        where: { id: ticketId },
        data: {
          status: "IN_PROGRESS",
          slaPausedAt: null,
          slaTotalPausedSeconds: ticket.slaTotalPausedSeconds + pausedSeconds,
          slaDueAt: newDueAt,
        },
      });
    }

    // Se postado por Admin, dispara notificação de NOVA_MENSAGEM para o cliente em background
    if (isAdmin && ticket.user.email) {
      sendTicketNotificationEmail({
        to: ticket.user.email,
        clientName: ticket.user.fullName || ticket.user.companyName || "Cliente",
        ticketNumber: ticket.ticketNumber,
        ticketTitle: ticket.title,
        messageSnippet: message || (attachmentPaths.length > 0 ? "A equipe anexou novos arquivos à sua demanda." : "Nova resposta postada pela equipe técnica."),
        actionUrl: "https://mindsite.com.br/portal/chamados",
        type: "NOVA_MENSAGEM",
      }).catch((mailErr) => {
        console.error("Falha ao despachar notificação de nova mensagem:", mailErr);
      });
    }

    revalidatePath("/portal/chamados");
    revalidatePath("/admin/chamados");
    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");

    return { success: true, commentId: comment.id, attachments: attachmentPaths };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido ao adicionar resposta.";
    console.error("Erro addTicketReplyAction:", message);
    return { success: false, error: message };
  }
}

/**
 * Atualizar Status do Chamado para AGUARDANDO_CLIENTE (Pausa de SLA, upload de evidências e notificação)
 */
export async function setTicketAwaitingClientAction(input: FormData | { ticketId: string; message?: string }) {
  try {
    let ticketId = "";
    let message = "";
    let rawFiles: unknown[] = [];

    if (input instanceof FormData) {
      ticketId = (input.get("ticketId") as string) || "";
      message = ((input.get("message") as string) || "").trim();
      rawFiles = input.getAll("files");
    } else {
      ticketId = input.ticketId || "";
      message = (input.message || "").trim();
    }

    const parsed = resolveTicketSchema.safeParse({ ticketId, message });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Dados inválidos." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Usuário não autenticado." };
    }

    const isAdmin =
      user.app_metadata?.role === "ADMIN" ||
      user.user_metadata?.role === "ADMIN" ||
      user.email === "contato@mindsite.com.br";

    if (!isAdmin) {
      return { success: false, error: "Apenas administradores podem marcar como aguardando validação do cliente." };
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { user: true },
    });

    if (!ticket) {
      return { success: false, error: "Chamado não encontrado." };
    }

    // Processamento de anexos e evidências de resolução no Storage
    await ensureBucketExists();
    const attachmentPaths: string[] = [];
    const emailAttachments: Array<{ filename: string; content: Buffer }> = [];

    for (const item of rawFiles) {
      if (item instanceof File && item.size > 0) {
        const cleanName = item.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(7)}_${cleanName}`;
        const storagePath = `tickets/${ticketId}/resolution/${uniqueName}`;

        const buffer = Buffer.from(await item.arrayBuffer());
        const { error: uploadError } = await supabaseAdmin.storage
          .from(PRIVATE_BUCKET)
          .upload(storagePath, buffer, {
            contentType: item.type || "application/octet-stream",
            upsert: true,
          });

        if (!uploadError) {
          attachmentPaths.push(storagePath);
          emailAttachments.push({
            filename: item.name,
            content: buffer,
          });

          try {
            await prisma.ticketAttachment.create({
              data: {
                fileName: item.name,
                fileUrl: storagePath,
                fileSize: item.size,
                mimeType: item.type || "application/octet-stream",
                ticketId,
              },
            });
          } catch {
            // Ignora erro secundário
          }
        } else {
          console.error("Erro no upload do anexo de resolução:", uploadError);
        }
      }
    }

    const now = new Date();

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "WAITING_CLIENT",
        slaPausedAt: now,
        resolvedAt: now,
      },
    });

    // Cria TicketComment com autor "Equipe MindSite" e array de anexos
    await prisma.ticketComment.create({
      data: {
        message: `⏳ Resolução Disponível para Validação:\n\n${message}`,
        authorName: "Equipe MindSite",
        isAdmin: true,
        attachments: attachmentPaths,
        ticketId,
      },
    });

    // Dispara e-mail via Resend para o cliente com attachments no payload
    if (ticket.user.email) {
      await sendTicketNotificationEmail({
        to: ticket.user.email,
        clientName: ticket.user.fullName || ticket.user.companyName || "Cliente",
        ticketNumber: ticket.ticketNumber,
        ticketTitle: ticket.title,
        messageSnippet: message,
        actionUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://mindsite.com.br"}/portal/dashboard`,
        type: "AGUARDANDO_CLIENTE",
        subject: `[Chamado #${ticket.ticketNumber}] Resolução Disponível para Validação`,
        attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
      }).catch((mailErr) => {
        console.error("Erro ao enviar e-mail de aguardando cliente:", mailErr);
      });
    }

    revalidatePath("/admin/chamados");
    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/chamados");

    return { success: true, ticket: updated };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao alterar status para aguardando cliente.";
    return { success: false, error: msg };
  }
}

/**
 * Aceitar Resolução pelo Cliente (Encerramento definitivo com feedback opcional)
 */
export async function acceptTicketResolutionAction(
  input: string | { ticketId: string; feedback?: string }
) {
  try {
    const ticketId = typeof input === "string" ? input : input.ticketId;
    const feedback = typeof input === "object" ? input.feedback?.trim() : undefined;

    if (!ticketId) {
      return { success: false, error: "ID do chamado não fornecido." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Usuário não autenticado." };
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { user: true },
    });

    if (!ticket) {
      return { success: false, error: "Chamado não encontrado." };
    }

    const isAdmin =
      user.app_metadata?.role === "ADMIN" ||
      user.user_metadata?.role === "ADMIN" ||
      user.email === "contato@mindsite.com.br";

    if (!isAdmin && ticket.userId !== user.id) {
      return { success: false, error: "Acesso não autorizado a este chamado." };
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
        slaPausedAt: null,
      },
    });

    const commentMessage = feedback
      ? `✅ Resolução aceita pelo cliente.\n\nAvaliação / Comentário: ${feedback}`
      : "✅ Resolução aceita e homologada pelo cliente. Chamado concluído com êxito.";

    await prisma.ticketComment.create({
      data: {
        message: commentMessage,
        authorName: user.user_metadata?.full_name || ticket.user.fullName || "Cliente",
        isAdmin: false,
        ticketId,
      },
    });

    revalidatePath("/portal/chamados");
    revalidatePath("/admin/chamados");
    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");

    return { success: true, ticket: updated };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao aceitar resolução.";
    return { success: false, error: msg };
  }
}

/**
 * Reabrir Chamado pelo Cliente (Com validação estrita Zod, postergação do SLA e anexos)
 */
export async function reopenTicketAction(formData: FormData) {
  try {
    const ticketId = formData.get("ticketId") as string;
    const reason = ((formData.get("reason") as string) || "").trim();

    const parsed = reopenTicketSchema.safeParse({ ticketId, reason });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || "Dados inválidos." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Usuário não autenticado." };
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { user: true },
    });

    if (!ticket) {
      return { success: false, error: "Chamado não encontrado." };
    }

    const isAdmin =
      user.app_metadata?.role === "ADMIN" ||
      user.user_metadata?.role === "ADMIN" ||
      user.email === "contato@mindsite.com.br";

    if (!isAdmin && ticket.userId !== user.id) {
      return { success: false, error: "Acesso não autorizado a este chamado." };
    }

    // Calcular tempo em que o chamado ficou pausado
    let pausedSeconds = 0;
    if (ticket.slaPausedAt) {
      pausedSeconds = Math.max(0, Math.floor((Date.now() - new Date(ticket.slaPausedAt).getTime()) / 1000));
    }

    const newTotalPaused = ticket.slaTotalPausedSeconds + pausedSeconds;
    const newDueAt = new Date(new Date(ticket.slaDueAt).getTime() + pausedSeconds * 1000);

    // Processar anexos opcionais da reabertura
    await ensureBucketExists();
    const rawFiles = formData.getAll("files");
    const attachmentPaths: string[] = [];

    for (const item of rawFiles) {
      if (item instanceof File && item.size > 0) {
        const cleanName = item.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(7)}_${cleanName}`;
        const storagePath = `tickets/${ticketId}/reopen/${uniqueName}`;

        const buffer = Buffer.from(await item.arrayBuffer());
        const { error: uploadError } = await supabaseAdmin.storage
          .from(PRIVATE_BUCKET)
          .upload(storagePath, buffer, {
            contentType: item.type || "application/octet-stream",
            upsert: true,
          });

        if (!uploadError) {
          attachmentPaths.push(storagePath);
          try {
            await prisma.ticketAttachment.create({
              data: {
                fileName: item.name,
                fileUrl: storagePath,
                fileSize: item.size,
                mimeType: item.type || "application/octet-stream",
                ticketId,
              },
            });
          } catch {
            // Ignora erro secundário
          }
        }
      }
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "IN_PROGRESS",
        slaPausedAt: null,
        slaTotalPausedSeconds: newTotalPaused,
        slaDueAt: newDueAt,
        reopenReason: reason,
        resolvedAt: null,
      },
    });

    // Registrar no histórico/timeline do chamado
    await prisma.ticketComment.create({
      data: {
        message: `🔄 Chamado Reaberto pelo Cliente:\n\n${reason}`,
        authorName: user.user_metadata?.full_name || ticket.user.fullName || "Cliente",
        isAdmin: false,
        attachments: attachmentPaths,
        ticketId,
      },
    });

    revalidatePath("/portal/chamados");
    revalidatePath("/admin/chamados");
    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");

    return { success: true, ticket: updated };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao reabrir chamado.";
    return { success: false, error: msg };
  }
}

/**
 * Obter Signed URL temporária (60 minutos) para visualizar ou baixar um anexo
 */
export async function getAttachmentSignedUrlAction(attachmentIdOrPath: string) {
  try {
    if (!attachmentIdOrPath) {
      return { success: false, error: "Identificador do anexo não fornecido." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Usuário não autenticado." };
    }

    let filePath = attachmentIdOrPath;

    // Se for UUID, busca o registro do anexo no banco para checar autorização
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attachmentIdOrPath);
    if (isUuid) {
      const attachment = await prisma.ticketAttachment.findUnique({
        where: { id: attachmentIdOrPath },
        include: { ticket: true },
      });
      if (attachment) {
        const isAdmin =
          user.app_metadata?.role === "ADMIN" ||
          user.user_metadata?.role === "ADMIN" ||
          user.email === "contato@mindsite.com.br";
        if (!isAdmin && attachment.ticket.userId !== user.id) {
          return { success: false, error: "Acesso não autorizado a este anexo." };
        }
        filePath = attachment.fileUrl;
      }
    }

    // Normalização de path
    if (filePath.includes("ticket-attachments/")) {
      filePath = filePath.split("ticket-attachments/")[1];
    } else if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const urlObj = new URL(filePath);
      const segments = urlObj.pathname.split("/").filter(Boolean);
      const bucketIdx = segments.indexOf("ticket-attachments");
      if (bucketIdx !== -1 && bucketIdx < segments.length - 1) {
        filePath = segments.slice(bucketIdx + 1).join("/");
      } else {
        filePath = segments.slice(-2).join("/");
      }
    }

    if (filePath.includes("?")) {
      filePath = filePath.split("?")[0];
    }

    await ensureBucketExists();

    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(filePath, 3600);

    if (signedError || !signedData?.signedUrl) {
      return {
        success: false,
        error: signedError?.message || "Arquivo não encontrado no bucket seguro.",
      };
    }

    return {
      success: true,
      signedUrl: signedData.signedUrl,
      filePath,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao gerar link do anexo.";
    return { success: false, error: msg };
  }
}
```

### 5.2. Código Completo de `app/api/cron/tickets-autoclose/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
  }

  const now = new Date();
  const seventyTwoHoursAgo = new Date(now.getTime() - 72 * 60 * 60 * 1000);

  try {
    // Busca chamados em WAITING_CLIENT sem manifestação há pelo menos 72 horas
    const ticketsToClose = await prisma.ticket.findMany({
      where: {
        status: "WAITING_CLIENT",
        OR: [
          { slaPausedAt: { lte: seventyTwoHoursAgo } },
          {
            slaPausedAt: null,
            updatedAt: { lte: seventyTwoHoursAgo },
          },
        ],
      },
      select: {
        id: true,
        ticketNumber: true,
        title: true,
        userId: true,
      },
    });

    const closedIds: string[] = [];

    for (const ticket of ticketsToClose) {
      await prisma.$transaction([
        prisma.ticket.update({
          where: { id: ticket.id },
          data: {
            status: "RESOLVED",
            resolvedAt: now,
            slaPausedAt: null,
          },
        }),
        prisma.ticketComment.create({
          data: {
            message:
              "Chamado encerrado automaticamente por inatividade após 72 horas em conformidade com as regras de SLA.",
            authorName: "Sistema MindSite (SLA Bot)",
            isAdmin: true,
            ticketId: ticket.id,
          },
        }),
      ]);

      closedIds.push(ticket.id);
    }

    return NextResponse.json({
      success: true,
      timestamp: now.toISOString(),
      closedCount: closedIds.length,
      closedTicketIds: closedIds,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[CRON AutoClose Tickets] Erro:", msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
```

### 5.3. Actions Complementares de Chamados e Storage em `app/actions/portal.ts` e `app/actions/admin.ts`

#### `app/actions/portal.ts` (linhas 501–755)
```ts
export async function addTicketCommentAction(ticketId: string, comment: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  if (!comment || !comment.trim()) {
    return { success: false, error: "O comentário não pode ser vazio." };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, status: true },
  });

  if (!ticket) {
    return { success: false, error: "Chamado não encontrado." };
  }

  const isAdmin = user.app_metadata?.role === "ADMIN" || user.email === "contato@mindsite.com.br";
  const authorName = isAdmin
    ? "Danilo (MindSite)"
    : user.user_metadata?.full_name || user.email?.split("@")[0] || "Cliente";

  await Promise.all([
    prisma.ticketComment.create({
      data: {
        ticketId,
        message: comment.trim(),
        authorName,
        isAdmin,
      },
    }),
    prisma.ticket.update({
      where: { id: ticketId },
      data: {
        updatedAt: new Date(),
        status: ticket.status === "WAITING_CLIENT" ? "OPEN" : ticket.status,
      },
    }),
  ]);

  revalidatePath("/portal/dashboard");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function createTicketAction(formData: {
  title: string;
  description: string;
  category: TicketCategory;
  projectId?: string;
  attachments?: Array<{ fileName: string; fileUrl: string; fileSize?: number; mimeType?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  try {
    let projectId = formData.projectId;
    if (!projectId) {
      const activeProject = await prisma.project.findFirst({
        where: { userId: user.id, isActive: true },
      });
      if (!activeProject) {
        return { success: false, error: "Nenhum projeto ativo associado ao cliente." };
      }
      projectId = activeProject.id;
    }

    // SLAs: BASIC = 24h, INTERMEDIATE = 72h, ADVANCED = 168h (7 dias)
    let slaHours = 24;
    if (formData.category === "INTERMEDIATE") slaHours = 72;
    if (formData.category === "ADVANCED") slaHours = 168;

    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const ticket = await prisma.ticket.create({
      data: {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        slaHours: slaHours,
        slaDueAt: slaDueAt,
        userId: user.id,
        projectId: projectId,
        attachments: {
          create:
            formData.attachments?.map((att) => ({
              fileName: att.fileName,
              fileUrl: att.fileUrl,
              fileSize: att.fileSize,
              mimeType: att.mimeType,
            })) || [],
        },
      },
    });

    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");
    return { success: true, ticketId: ticket.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro ao registrar chamado.";
    return { success: false, error: message };
  }
}

// 1. Geração de Signed URL segura com validade temporária (60 minutos)
export async function getAttachmentSignedUrlAction(attachmentIdOrUrl: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  try {
    let filePath = attachmentIdOrUrl;

    // Localiza registro do anexo no banco caso seja passado o ID ou a URL
    const attachment = await prisma.ticketAttachment.findFirst({
      where: {
        OR: [{ id: attachmentIdOrUrl }, { fileUrl: attachmentIdOrUrl }],
      },
      select: {
        fileUrl: true,
        ticket: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (attachment) {
      const isAdmin =
        user.app_metadata?.role === "ADMIN" ||
        user.user_metadata?.role === "ADMIN" ||
        user.email === "contato@mindsite.com.br";
      if (!isAdmin && attachment.ticket.userId !== user.id) {
        return { success: false, error: "Acesso não autorizado a este anexo." };
      }
      filePath = attachment.fileUrl;
    }

    // Normaliza o caminho caso venha com URL pública estática antiga do Supabase
    if (filePath.includes("ticket-attachments/")) {
      filePath = filePath.split("ticket-attachments/")[1];
    } else if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const urlObj = new URL(filePath);
      const segments = urlObj.pathname.split("/").filter(Boolean);
      const bucketIdx = segments.indexOf("ticket-attachments");
      if (bucketIdx !== -1 && bucketIdx < segments.length - 1) {
        filePath = segments.slice(bucketIdx + 1).join("/");
      } else {
        filePath = segments.slice(-2).join("/");
      }
    }

    if (filePath.includes("?")) {
      filePath = filePath.split("?")[0];
    }

    // Garante a existência do bucket privado no Supabase
    try {
      await supabaseAdmin.storage.createBucket("ticket-attachments", { public: false });
    } catch {
      // Ignora caso bucket já exista
    }

    // Gera Signed URL com validade de 60 minutos (3600 segundos)
    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from("ticket-attachments")
      .createSignedUrl(filePath, 3600);

    if (signedError || !signedData?.signedUrl) {
      console.error("Erro ao gerar Signed URL do anexo:", signedError);
      return {
        success: false,
        error: signedError?.message || "Arquivo não encontrado no armazenamento seguro.",
      };
    }

    return { success: true, signedUrl: signedData.signedUrl };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro interno ao processar anexo.";
    console.error("Exceção ao gerar Signed URL:", message);
    return { success: false, error: message };
  }
}

// 2. Upload de anexo sob demanda (apenas ao Salvar o chamado)
export async function uploadTicketAttachmentAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  const file = formData.get("file") as File;
  if (!file) {
    return { success: false, error: "Nenhum arquivo enviado." };
  }

  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileExt = file.name.split(".").pop() || "bin";
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    try {
      await supabaseAdmin.storage.createBucket("ticket-attachments", { public: false });
    } catch {
      // Ignora caso bucket já exista
    }

    const { error: uploadError } = await supabaseAdmin.storage
      .from("ticket-attachments")
      .upload(filePath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: true,
      });

    if (uploadError) {
      console.error("Erro no upload do anexo:", uploadError);
      return { success: false, error: uploadError.message };
    }

    return {
      success: true,
      fileName: file.name,
      fileUrl: filePath,
      fileSize: file.size,
      mimeType: file.type,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido no upload do anexo.";
    return { success: false, error: message };
  }
}
```

#### `app/actions/admin.ts` — Reclassificação, Status, Abertura pelo Admin e Comentário (linhas 639–747, 885–1051, 1334–1400)
```ts
// Reclassificação de chamados (ajustando categoria e recalculando SLA automaticamente)
export async function reclassifyTicketAction(
  ticketId: string,
  newCategory: TicketCategory
) {
  await assertAdmin();

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, createdAt: true },
  });

  if (!ticket) {
    return { success: false, error: "Chamado não encontrado." };
  }

  // Define novas horas de SLA
  let slaHours = 24;
  if (newCategory === "INTERMEDIATE") {
    slaHours = 72;
  } else if (newCategory === "ADVANCED") {
    slaHours = 168; // 7 dias
  }

  // Recalcula SLA baseado na data de criação original do chamado
  const slaDueAt = new Date(ticket.createdAt.getTime() + slaHours * 60 * 60 * 1000);

  await prisma.ticket.update({
    where: { id: ticketId },
    data: {
      category: newCategory,
      slaHours,
      slaDueAt,
    },
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/portal/dashboard");

  return {
    success: true,
    message: `Chamado reclassificado para ${newCategory}. SLA recalculado para ${slaHours}h.`,
  };
}

// Atualização de status de chamado (OPEN -> IN_PROGRESS -> WAITING_CLIENT -> RESOLVED)
export async function updateTicketStatusAction(
  ticketId: string,
  newStatus: TicketStatus
) {
  await assertAdmin();

  const dataToUpdate: {
    status: TicketStatus;
    resolvedAt?: Date | null;
    slaPausedAt?: Date | null;
  } = { status: newStatus };

  const now = new Date();

  if (newStatus === "RESOLVED") {
    dataToUpdate.resolvedAt = now;
    dataToUpdate.slaPausedAt = null;
  } else if (newStatus === "WAITING_CLIENT") {
    dataToUpdate.resolvedAt = now;
    dataToUpdate.slaPausedAt = now;
  } else {
    dataToUpdate.resolvedAt = null;
    dataToUpdate.slaPausedAt = null;
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id: ticketId },
    data: dataToUpdate,
    select: {
      ticketNumber: true,
      title: true,
      user: {
        select: {
          email: true,
          fullName: true,
          companyName: true,
        },
      },
    },
  });

  if (newStatus === "WAITING_CLIENT" && updatedTicket.user.email) {
    sendTicketNotificationEmail({
      to: updatedTicket.user.email,
      clientName: updatedTicket.user.fullName || updatedTicket.user.companyName || "Cliente",
      ticketNumber: updatedTicket.ticketNumber,
      ticketTitle: updatedTicket.title,
      messageSnippet: "A equipe concluiu o atendimento desta demanda e aguarda sua homologação no portal.",
      actionUrl: "https://mindsite.com.br/portal/chamados",
      type: "AGUARDANDO_CLIENTE",
    }).catch((mailErr) => {
      console.error("Erro ao enviar email de aguardando cliente:", mailErr);
    });
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/portal/dashboard");
  revalidatePath("/admin/chamados");
  revalidatePath("/portal/chamados");

  return { success: true };
}
```
```ts
// Abertura Administrativa de Chamado em nome do Cliente (linhas 886-1051)
export async function createTicketForClientAction(
  input:
    | FormData
    | {
        clientId: string;
        projectId: string;
        title: string;
        category: TicketCategory;
        description: string;
      }
) {
  await assertAdmin();

  let clientId = "";
  let projectId = "";
  let title = "";
  let category: TicketCategory = TicketCategory.BASIC;
  let description = "";
  let files: File[] = [];

  if (input instanceof FormData) {
    clientId = (input.get("clientId") as string) || "";
    projectId = (input.get("projectId") as string) || "";
    title = (input.get("title") as string) || "";
    category = ((input.get("category") as TicketCategory) || TicketCategory.BASIC);
    description = (input.get("description") as string) || "";
    files = (input.getAll("files") as File[]).filter((f) => f && f.size > 0);
  } else {
    clientId = input.clientId;
    projectId = input.projectId;
    title = input.title;
    category = input.category;
    description = input.description;
  }

  if (!clientId || !projectId || !title?.trim() || !description?.trim()) {
    return { success: false, error: "Preencha todos os campos obrigatórios." };
  }

  const client = await prisma.user.findUnique({
    where: { id: clientId },
    select: {
      id: true,
      email: true,
      fullName: true,
      companyName: true,
      projects: {
        where: { id: projectId },
        select: { id: true, name: true },
      },
    },
  });

  if (!client) {
    return { success: false, error: "Cliente não encontrado." };
  }

  const project = client.projects[0];
  if (!project) {
    return { success: false, error: "Projeto selecionado não pertence ao cliente." };
  }

  let slaHours = 24;
  if (category === TicketCategory.INTERMEDIATE) slaHours = 72;
  if (category === TicketCategory.ADVANCED) slaHours = 168; // 7 dias

  const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

  const ticket = await prisma.ticket.create({
    data: {
      title: title.trim(),
      description: description.trim(),
      category,
      slaHours,
      slaDueAt,
      userId: client.id,
      projectId: project.id,
      status: TicketStatus.OPEN,
    },
  });

  // Upload de múltiplos anexos enviados pelo Admin para o bucket privado ticket-attachments
  if (files.length > 0) {
    try {
      await supabaseAdmin.storage.createBucket("ticket-attachments", {
        public: false,
        fileSizeLimit: 10485760,
      });
    } catch {
      // Bucket já existe
    }

    const attachmentRecords: Array<{
      ticketId: string;
      fileName: string;
      fileUrl: string;
      fileSize: number;
      mimeType: string;
    }> = [];

    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `tickets/${ticket.id}/admin_${Date.now()}_${safeName}`;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const { error: upErr } = await supabaseAdmin.storage
        .from("ticket-attachments")
        .upload(filePath, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });

      if (!upErr) {
        attachmentRecords.push({
          ticketId: ticket.id,
          fileName: file.name,
          fileUrl: filePath,
          fileSize: file.size,
          mimeType: file.type || "application/octet-stream",
        });
      } else {
        console.error("Erro ao enviar anexo admin para ticket-attachments:", upErr);
      }
    }

    if (attachmentRecords.length > 0) {
      await prisma.ticketAttachment.createMany({
        data: attachmentRecords,
      });
    }
  }

  // Notificar cliente por e-mail com template institucional
  try {
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const emailHtml = renderTicketNotificationEmailHtml({
        clientName: client.fullName || client.companyName || "Cliente",
        ticketNumber: ticket.ticketNumber,
        ticketTitle: ticket.title,
        category: category as "BASIC" | "INTERMEDIATE" | "ADVANCED",
        slaHours,
        slaDueAt: slaDueAt.toLocaleString("pt-BR"),
        description: ticket.description,
        projectName: project.name,
        portalUrl: "https://mindsite.com.br/portal/dashboard",
      });

      await resend.emails.send({
        from: "MindSite Suporte <suporte@mindsite.com.br>",
        to: client.email,
        subject: `[Chamado #${ticket.ticketNumber}] ${ticket.title} — MindSite Suporte`,
        html: emailHtml,
      });
    }
  } catch (err: unknown) {
    console.error("Erro ao enviar e-mail de notificação de chamado:", err);
  }

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin");
  revalidatePath("/portal/dashboard");

  return { success: true, ticketId: ticket.id, ticketNumber: ticket.ticketNumber };
}
```
```ts
// Comentário rápido no Admin (linhas 1334-1400)
export async function addTicketCommentAction(ticketId: string, message: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  if (!message?.trim()) {
    return { success: false, error: "O comentário não pode ser vazio." };
  }

  const isAdmin = user.app_metadata?.role === "ADMIN" || user.email === "contato@mindsite.com.br";
  const authorName = isAdmin
    ? "Danilo (MindSite)"
    : user.user_metadata?.full_name || user.email || "Cliente";

  try {
    const [comment] = await Promise.all([
      prisma.ticketComment.create({
        data: {
          ticketId,
          message: message.trim(),
          authorName,
          isAdmin,
        },
        select: {
          id: true,
          message: true,
          authorName: true,
          isAdmin: true,
        },
      }),
      prisma.ticket.update({
        where: { id: ticketId },
        data: {
          updatedAt: new Date(),
          ...(isAdmin ? { status: TicketStatus.IN_PROGRESS } : { status: TicketStatus.OPEN }),
        },
        select: { id: true },
      }),
    ]);

    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");
    return { success: true, comment };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao comentar chamado";
    return { success: false, error: message };
  }
}

// Obter Signed URL temporária de anexo
export async function getAttachmentSignedUrlAction(attachmentIdOrUrl: string) {
  const { getAttachmentSignedUrlAction: getUrl } = await import("@/app/actions/portal");
  return getUrl(attachmentIdOrUrl);
}
```

### 5.4. Fluxo de Storage Privado, Signed URLs e Notificações de Chamados

#### Buckets Supabase Storage e Fluxo de Anexos
1. **`ticket-attachments` (Privado — `{ public: false }`):**
   - **Abertura pelo Cliente (`PortalDashboardView.tsx` + `app/actions/portal.ts`):** upload diferido ao salvar; `uploadTicketAttachmentAction` envia o buffer para `${user.id}/${Date.now()}-${rand}.${ext}` e retorna `fileUrl` (= caminho relativo). Em seguida `createTicketAction` cria os registros `TicketAttachment`.
   - **Abertura pelo Admin (`createTicketForClientAction` em `app/actions/admin.ts`):** cria o bucket com `fileSizeLimit: 10485760` (10MB), sobe para `tickets/${ticket.id}/admin_${Date.now()}_${safeName}` e grava `TicketAttachment`.
   - **Respostas (`addTicketReplyAction` em `app/actions/tickets.ts`):** sobe para `tickets/${ticketId}/replies/${uniqueName}`, grava no array `TicketComment.attachments` e também cria `TicketAttachment`.
   - **Resolução/Homologação (`setTicketAwaitingClientAction` em `app/actions/tickets.ts`):** sobe para `tickets/${ticketId}/resolution/${uniqueName}`, grava no `TicketComment.attachments` e `TicketAttachment`, e anexa os buffers diretamente no e-mail via Resend.
   - **Reabertura (`reopenTicketAction` em `app/actions/tickets.ts`):** sobe para `tickets/${ticketId}/reopen/${uniqueName}`, grava no `TicketComment.attachments` e `TicketAttachment`.
   - **Geração de Signed URL (validade 3600s / 60 min):** existem **duas implementações distintas** de `getAttachmentSignedUrlAction`:
     - `app/actions/tickets.ts` (usada por `PortalDashboardView.tsx`): só consulta `prisma.ticketAttachment.findUnique({ where: { id } })` se a string for UUID; se for passado um `storagePath` direto (como os itens de `comment.attachments` que são strings de caminho, não UUIDs!), **não há validação de pertencimento (`ticket.userId === user.id`) antes de gerar a Signed URL** (qualquer usuário autenticado que conheça o `filePath` consegue gerar uma Signed URL!).
     - `app/actions/portal.ts` (usada por `AdminDashboardView.tsx` via proxy em `admin.ts` e por `ClientPortalView.tsx`): consulta `findFirst({ OR: [{ id }, { fileUrl }] })`; porém se não encontrar `attachment` no banco, prossegue e gera a Signed URL da mesma forma sem bloquear!
2. **`expense-receipts` (Conflito Público vs Privado):**
   - `app/actions/admin.ts` (`uploadExpenseReceiptAction`, linha 857) cria o bucket como **`{ public: true }`** e usa `.getPublicUrl(fileName)`.
   - `app/actions/expenses.ts` (`attachExpenseReceiptAction`, linha 105) cria o bucket como **`{ public: false }`** e usa `createSignedUrl(cleanPath, 3600)`.
   - Se o bucket já existir como privado, `uploadExpenseReceiptAction` retorna uma `publicUrl` que dará 404/403; se já existir como público, `attachExpenseReceiptAction` envia arquivos para um bucket público.
3. **`avatars` (Público):** usado diretamente no cliente em `PortalProfileView.tsx` com `supabase.storage.from("avatars").upload(...)` e `.getPublicUrl(...)`.

#### Mapeamento de E-mails por Evento do Ciclo de Chamados
| Evento | Origem | Dispara E-mail? | Destinatário / Template / Observação |
| :--- | :--- | :--- | :--- |
| Abertura pelo Cliente | `createTicketAction` (`portal.ts`) | **NÃO** | Nem para o cliente, nem para o admin (`contato@mindsite.com.br`). |
| Abertura pelo Admin | `createTicketForClientAction` (`admin.ts`) | **SIM** | Cliente, via `lib/mail/ticketCreatedTemplate.ts`, `from: "MindSite Suporte <suporte@mindsite.com.br>"`, sem checar `{ data, error }`. |
| Resposta do Cliente | `addTicketReplyAction` (`tickets.ts`) | **NÃO** | Se `!isAdmin`, atualiza SLA caso estivesse `WAITING_CLIENT`, mas não notifica o admin. |
| Resposta do Admin via `addTicketReplyAction` | `addTicketReplyAction` (`tickets.ts`) | **SIM** | Cliente, via `sendTicketNotificationEmail` (`NOVA_MENSAGEM`), `from: "MindSite <no-reply@mindsite.com.br>"`. |
| Resposta do Admin no Painel Admin | `addTicketCommentAction` (`admin.ts` / `AdminDashboardView.tsx:876`) | **NÃO** | **A UI do Admin chama `addTicketCommentAction` de `admin.ts`, que apenas grava no banco e não dispara e-mail ao cliente!** |
| Mudança para `WAITING_CLIENT` (Modal Resolução) | `setTicketAwaitingClientAction` (`tickets.ts`) | **SIM** | Cliente, via `sendTicketNotificationEmail` (`AGUARDANDO_CLIENTE`) + anexos binários; pausa SLA e grava `resolvedAt: now` prematuramente. |
| Mudança para `WAITING_CLIENT` (Select rápido) | `updateTicketStatusAction` (`admin.ts`) | **SIM** | Cliente, via `sendTicketNotificationEmail` (`AGUARDANDO_CLIENTE`) sem anexos e sem criar `TicketComment`. |
| Aceite de Resolução (`RESOLVED`) | `acceptTicketResolutionAction` (`tickets.ts`) | **NÃO** | Atualiza para `RESOLVED` e cria comentário, sem notificar admin. |
| Mudança manual para `RESOLVED` | `updateTicketStatusAction` (`admin.ts`) | **NÃO** | Apenas atualiza banco. |
| Encerramento automático 72h (`RESOLVED`) | `app/api/cron/tickets-autoclose/route.ts` | **NÃO** | Encerra tickets em `WAITING_CLIENT` há >= 72h e cria comentário do `SLA Bot`, sem notificar cliente ou admin. |
| Reabertura pelo Cliente | `reopenTicketAction` (`tickets.ts`) | **NÃO** | Retoma SLA somando tempo pausado, volta para `IN_PROGRESS`, sem notificar admin. |

---

## 6. Checklist de Inconsistências & Suspeitas Encontradas no Código

### A. Críticas (Segurança, Financeiro e Perda Silenciosa de Mensageria)
- [ ] **Baixa fraudulenta via URL de retorno (`app/portal/dashboard/page.tsx:52-140`):** Qualquer usuário logado que acessar `/portal/dashboard?payment=success` dispara a liquidação atômica de sua fatura (`status: "PAID"`) sem validação na API da InfinitePay. O fallback das linhas 88–100 ainda liquida a fatura em aberto mais recente do usuário se não houver `order_nsu`/`slug` válidos.
- [ ] **Webhook InfinitePay sem autenticação nem validação de status (`app/api/webhooks/infinitepay/route.ts:67-187`):** Não valida assinatura/HMAC/segredo nem verifica se `status === "paid"`/`"approved"`. Qualquer POST com JSON que não seja um dos 4 eventos ignorados liquida a fatura correspondente no banco; também não valida `paid_amount` contra `invoice.totalAmount`.
- [ ] **Engolimento silencioso de erros do Resend (`{ data, error }` ignorado):** Em `app/api/cron/invoices-lifecycle/route.ts` (linhas 186, 255, 319, 389, 412, 483), `app/api/cron/billing/route.ts`, `app/api/webhooks/infinitepay/route.ts:220`, `app/actions/admin.ts:1035,1311` e `app/actions/adminClients.ts:589`, o retorno `{ data, error }` do `resend.emails.send` é ignorado. Falhas de domínio não verificado, SPF/DKIM ou remetente inválido não lançam exceção, mas o sistema marca os flags no banco e reporta sucesso.
- [ ] **Colisão de coluna `reminderSentAt` no cron de cobrança (`app/api/cron/invoices-lifecycle/route.ts:155,197,224,266`):** `ABANDONED_3H` e `UPCOMING_5D` leem e gravam o mesmo campo `reminderSentAt`. Toda fatura que recebe o aviso `ABANDONED_3H` jamais receberá o lembrete `UPCOMING_5D` (`D-5`).
- [ ] **Janela de 31h no cron de cobrança (`app/api/cron/invoices-lifecycle/route.ts:41-63`):** `getBrasiliaDayRange` usa `[targetMidnightUtc - 4h, targetMidnightUtc + 27h]` (de `17:00 BRT` da véspera até `00:00 BRT` do dia seguinte), gerando sobreposição de 7 horas entre dias consecutivos para datas salvas após as 17h BRT.
- [ ] **Autorização opcional em `getAttachmentSignedUrlAction` (`app/actions/tickets.ts:533-549` e `app/actions/portal.ts:632-655`):** Se o caller passar um `storagePath` direto (não-UUID, padrão usado em `TicketComment.attachments`) ou um path não encontrado em `TicketAttachment`, a função gera a Signed URL sem validar `ticket.userId === user.id`.
- [ ] **Cron `/api/cron/tickets-autoclose` sem falha se `CRON_SECRET` estiver ausente (`app/api/cron/tickets-autoclose/route.ts:6`):** A verificação `if (process.env.CRON_SECRET && ...)` libera acesso público não autenticado ao endpoint caso `CRON_SECRET` esteja indefinido no ambiente.

### B. Integridade Financeira & Regras de Negócio
- [ ] **Parcelas `SCHEDULED` e `SUSTAINABILITY` não são faturadas automaticamente:** O cron `invoices-lifecycle` não gera `Invoice` para parcelas agendadas nem para mensalidades recorrentes de sustentação.
- [ ] **Incremento de `Contract.paidAmount` fora de `$transaction`:** Tanto em `app/api/webhooks/infinitepay/route.ts:190-197` quanto em `app/portal/dashboard/page.tsx:124-131`, a atualização de `Contract.paidAmount` ocorre fora do `prisma.$transaction([...])`.
- [ ] **Fatura consolidada com `includeCurrentInvoice` não quita/cancela a fatura antiga (`app/actions/portal.ts:834-840`):** Cria uma nova `Invoice` com item descritivo `"Fatura Vigente (INV-...)"` sem vínculo com a `Invoice` original, mantendo a antiga em aberto após o pagamento.
- [ ] **Webhook busca `slug` apenas em `gatewayInvoiceUrl` (`app/api/webhooks/infinitepay/route.ts:134-136`):** Diferente de `app/portal/dashboard/page.tsx:70`, o webhook não inclui `{ gatewayPaymentId: slug }` na busca `OR`, apesar de `portal.ts:923` e `admin.ts:1260` gravarem `slug` em `gatewayPaymentId`.
- [ ] **Formatação de `rawAmount` no recibo do webhook (`app/api/webhooks/infinitepay/route.ts:216-218`):** A heurística `rawAmount > 1000 ? rawAmount / 100 : rawAmount` exibe valores em centavos menores ou iguais a `1000` (R$ 10,00) multiplicados por 100 (ex.: `500` vira `R$ 500,00`), enquanto `1000` em reais (R$ 1.000,00) permanece `1000` e `1500` em reais (R$ 1.500,00) vira `R$ 15,00`.
- [ ] **Fallback de URL de checkout inválida (`app/actions/portal.ts:911` e `app/actions/admin.ts:1251`):** Se `createInfinitePayCheckoutLink` falhar, ambos salvam `https://pay.infinitepay.io/checkout/${invoiceNumber}` em `gatewayInvoiceUrl` — URL fictícia que não pertence ao link real da InfinitePay e, uma vez gravada, impede `ensureInvoiceCheckoutUrl` no cron de tentar gerar um link novo (`if (inv.gatewayInvoiceUrl) return inv.gatewayInvoiceUrl`).
- [ ] **Ausência de tabela de auditoria de webhooks:** `AuditLog` não registra eventos financeiros/webhooks; apenas logs de console são emitidos.

### C. Divergências Estruturais (`lib/` vs `src/lib/`), Rotas, Tipagem e Código Duplicado
- [ ] **Duplicidade de `middleware.ts`:** Existem `middleware.ts` (raiz, ativo) e `app/middleware.ts` (obsoleto, sem bypass de `/api/webhooks` e `/api/cron`).
- [ ] **Espelhamento confuso entre raiz e `src/` (`tsconfig.json` `"@/*": ["./*", "./src/*"]`):**
  - `lib/prisma.ts` e `src/lib/prisma.ts` são duas cópias independentes (e nenhuma atribui `globalThis.prisma` em `production`).
  - `lib/mail/adminInvoiceOverdueTemplate.ts` e `lib/mail/invoiceReminderTemplate.ts` re-exportam de `@/src/lib/mail/*`, enquanto os outros 6 templates em `src/lib/mail/*` re-exportam de `lib/mail/*` (usando caminhos mistos `../../../lib/mail/*` e `@/lib/mail/*`).
  - `src/_actions/*`, `src/app/actions/adminClients.ts` e `src/app/portal/perfil/page.tsx` existem como wrappers/duplicatas paralelas às rotas e actions na raiz `app/`.
- [ ] **Duplicação de Server Actions de chamados:**
  - `getAttachmentSignedUrlAction` existe tanto em `app/actions/portal.ts` quanto em `app/actions/tickets.ts` (com lógicas de busca/autorização diferentes).
  - `addTicketCommentAction` existe tanto em `app/actions/portal.ts` quanto em `app/actions/admin.ts` (e nenhuma das duas envia e-mail, apesar de `AdminDashboardView.tsx` usar `addTicketCommentAction` de `admin.ts` para responder ao cliente!).
- [ ] **Divergência de visibilidade do bucket `expense-receipts`:** Criado como `{ public: true }` em `app/actions/admin.ts:857` e como `{ public: false }` em `app/actions/expenses.ts:105`.
- [ ] **Rotas quebradas referenciadas em e-mails e `revalidatePath`:** `/portal` e `/admin` não possuem `page.tsx` (apenas `/portal/dashboard` e `/admin/dashboard`), gerando 404 quando acessados diretamente pelos links dos templates de e-mail (`https://mindsite.com.br/portal` e `https://mindsite.com.br/admin`).
- [ ] **Divergência de variável de ambiente de URL:** `.env.example` documenta `NEXT_PUBLIC_SITE_URL`, mas todo o código usa `NEXT_PUBLIC_APP_URL`.
- [ ] **Divergência de checagem de admin por `user_metadata` vs `app_metadata`:** `middleware.ts`, `assertAdmin` (`admin.ts`), `assertAdminUser` (`adminClients.ts`, `finance.ts`, `expenses.ts`) e `tickets.ts` aceitam `user.user_metadata?.role === "ADMIN"` (editável pelo usuário no Supabase Auth se não restringido) ou `user.email === "contato@mindsite.com.br"`, enquanto `adminClients.ts` (`createClientWithProjectsAction`, `getClientsListAction`, `updateClientAction`, etc.) exige estritamente `user.app_metadata?.role === "ADMIN"`.
- [ ] **Configuração inválida em `next.config.ts`:** Mistura sintaxe ESM (`const nextConfig: NextConfig = ...; export default nextConfig`) com CommonJS (`module.exports = { allowedDevOrigins: ['192.168.2.12'] }`), sobrescrevendo `nextConfig` em runtime CommonJS ou causando conflito de configuração.
- [ ] **`revalidatePath` dentro de Server Component render (`app/portal/dashboard/page.tsx:138`):** Chamar `revalidatePath("/portal/dashboard")` durante a renderização da página é inválido no Next.js App Router e gera erro capturado silenciosamente pelo `catch` na linha 141.
- [ ] **Divergência de assinatura de `renderAdminInvoiceOverdueEmailHtml` em `app/api/dev/mail-preview/route.ts:114` vs `app/api/cron/invoices-lifecycle/route.ts:398`:** `mail-preview` passa `amount: 1500.0` (sem `invoiceId`), enquanto `invoices-lifecycle` passa `totalAmount` e `invoiceId`.
- [ ] **`setTicketAwaitingClientAction` define `resolvedAt: now` prematuramente (`app/actions/tickets.ts:271` e `app/actions/admin.ts:704`):** Ao mover um chamado para `WAITING_CLIENT` (aguardando homologação), `resolvedAt` já é preenchido antes de o status ser `RESOLVED`.
- [ ] **Cron legado órfão (`app/api/cron/billing/route.ts`):** Permanece no repositório com templates HTML inline antigos e cálculo `Math.ceil` em UTC, sem estar agendado em `vercel.json`.
- [ ] **Componente morto (`app/portal/dashboard/ClientPortalView.tsx`):** Não é importado em nenhuma rota nem componente do projeto.
