"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin, createAdminClient } from "@/lib/supabase/admin";
import { prisma } from "@/lib/prisma";
import { ContractType, ContractStatus, InvoiceStatus, PaymentMethod, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { sendTransactionalEmail } from "@/lib/resend";
import {
  renderWelcomeEmailHtml,
  WELCOME_EMAIL_SUBJECT,
} from "@/lib/mail/welcomeTemplate";
import {
  createPasswordSetupToken,
  generateDisposablePassword,
} from "@/lib/passwordSetup";
import { renderNewProjectNotificationEmailHtml } from "@/lib/mail/newProjectTemplate";
import { renderInvoiceEmailHtml } from "@/lib/mail/invoiceTemplate";
import { renderContractSignatureEmailHtml } from "@/lib/mail/contractSignatureTemplate";
import { getAutentiqueDocument } from "@/lib/integrations/autentique";
import {
  ensureAsaasCustomer,
  createAsaasPayment,
  deleteAsaasPayment,
  type AsaasBillingType,
} from "@/lib/payment/asaas";
import { parseLocalDate, isDateStrictlyOverdue, getAppBaseUrl } from "@/lib/utils";
import {
  addMonthsToBillingMonth,
  clampBillingDay,
  closeMonthlyInvoiceForClient,
  diffBillingMonths,
  formatBillingMonthBr,
  getBillingDateForMonth,
  getBillingMonthFromDate,
  getClientNextCyclePreview,
} from "@/lib/billing/consolidateInvoice";

import type { ProjectInputDTO, ClientDTO } from "./adminClients.types";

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

// 1. Criar Cliente com Rollback Seguro, Telemetria Ativa e Remetente Oficial Resend
export async function createClientWithProjectsAction(data: ClientDTO) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  // Validação matemática do setup
  for (const proj of data.projects) {
    if (proj.setupAmount > 0) {
      const sum = proj.installments.reduce((acc: number, curr: { amount: number | string }) => acc + (Number(curr.amount) || 0), 0);
      if (Math.abs(sum - proj.setupAmount) > 0.01) {
        return {
          success: false,
          error: `No projeto "${proj.name}", a soma das parcelas (R$ ${sum.toFixed(2)}) não confere com o valor total (R$ ${proj.setupAmount.toFixed(2)}).`,
        };
      }
    }
  }

  let createdAuthUserId: string | null = null;
  const cleanAutentiqueDocId = data.autentiqueDocId?.trim() || "";
  // Senha longa aleatória descartável: impede acesso antes da definição segura via link único
  const disposablePassword = generateDisposablePassword();
  const { rawToken, tokenHash, expiresAt } = createPasswordSetupToken();

  try {
    // 1. Provisão no Supabase Auth via Admin Client
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: data.primaryEmail,
      password: disposablePassword,
      email_confirm: true,
      app_metadata: { role: "CLIENT" },
      user_metadata: {
        full_name: data.fullName,
        company_name: data.companyName,
        first_login: true,
      },
    });

    if (authError || !authData.user) {
      return { success: false, error: authError?.message || "Erro no Supabase Auth." };
    }

    createdAuthUserId = authData.user.id;
    const userId = createdAuthUserId;

    // 2. Persistência atômica no banco relacional via Prisma
    const safeBillingDay = clampBillingDay(data.billingDay);
    await prisma.$transaction(
      async (tx) => {
        await tx.user.create({
          data: {
            id: userId,
            email: data.primaryEmail,
            secondaryEmail: data.secondaryEmail || null,
            fullName: data.fullName,
            companyName: data.companyName || null,
            phone: data.phone || null,
            document: data.document || null,
            address: data.address || null,
            billingDay: safeBillingDay,
            autentiqueDocId: cleanAutentiqueDocId || null,
            passwordSetupToken: tokenHash,
            passwordSetupExpiresAt: expiresAt,
            role: UserRole.CLIENT,
          },
        });

        for (const proj of data.projects) {
          const slug = `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).substring(7)}`;

          const createdProject = await tx.project.create({
            data: {
              name: proj.name,
              slug: slug,
              domain: proj.domain || null,
              description: proj.description || null,
              userId: userId,
            },
          });

          if (proj.setupAmount > 0) {
            const setupContract = await tx.contract.create({
              data: {
                title: `Setup & Implantação - ${proj.name}`,
                contractType: ContractType.PROJECT_DEV,
                totalAmount: proj.setupAmount,
                userId: userId,
                projectId: createdProject.id,
                autentiqueDocId: cleanAutentiqueDocId || null,
              },
            });

            for (let i = 0; i < proj.installments.length; i++) {
              const inst = proj.installments[i];
              const instBillingMonth =
                inst.billingMonth && /^\d{4}-\d{2}$/.test(inst.billingMonth)
                  ? inst.billingMonth
                  : getBillingMonthFromDate(parseLocalDate(inst.scheduledDate));
              const instScheduledDate = inst.scheduledDate
                ? parseLocalDate(inst.scheduledDate)
                : getBillingDateForMonth(instBillingMonth, safeBillingDay);
              await tx.contractInstallment.create({
                data: {
                  installmentNumber: i + 1,
                  amount: inst.amount,
                  scheduledDate: instScheduledDate,
                  billingMonth: instBillingMonth,
                  description: inst.description || `Parcela ${i + 1}`,
                  contractId: setupContract.id,
                },
              });
            }
          }

          if (proj.sustainabilityPlan !== "NONE") {
            let planPrice = 100;
            let planTitle = "Plano Essential";

            if (proj.sustainabilityPlan === "DEVELOPMENT") {
              planPrice = 300;
              planTitle = "Plano Development";
            } else if (proj.sustainabilityPlan === "ADVANCED") {
              planPrice = 700;
              planTitle = "Plano Advanced";
            } else if (proj.sustainabilityPlan === "CUSTOM") {
              planPrice = Number(proj.customPlanAmount) || 0;
              planTitle = `Plano Customizado (R$ ${planPrice.toFixed(2)})`;
            }

            await tx.contract.create({
              data: {
                title: `Sustentação Mensal - ${planTitle} (${proj.name})`,
                contractType: ContractType.SUSTAINABILITY,
                totalAmount: planPrice,
                startDate: proj.sustainabilityStartDate ? parseLocalDate(proj.sustainabilityStartDate) : new Date(),
                userId: userId,
                projectId: createdProject.id,
                autentiqueDocId: cleanAutentiqueDocId || null,
              },
            });
          }
        }
      },
      { timeout: 15000 }
    );

    // 3. Consulta segura ao Autentique (se informado) e Disparo do E-mail de Boas-Vindas (Link Único 72h)
    try {
      let contractSignUrl: string | undefined = undefined;

      if (cleanAutentiqueDocId) {
        try {
          const autentiqueDoc = await getAutentiqueDocument(cleanAutentiqueDocId, {
            clientEmail: data.primaryEmail,
          });
          if (autentiqueDoc?.signUrl) {
            contractSignUrl = autentiqueDoc.signUrl;
          } else {
            console.warn(
              `[Autentique Onboarding] Documento ${cleanAutentiqueDocId} não retornou link de assinatura disponível. E-mail de boas-vindas será enviado sem botão de assinatura.`
            );
          }
        } catch (autentiqueError: unknown) {
          const authErrMsg =
            autentiqueError instanceof Error ? autentiqueError.message : "Erro desconhecido";
          console.error(
            `[Autentique Onboarding] Falha ao consultar documento ${cleanAutentiqueDocId}:`,
            authErrMsg
          );
          contractSignUrl = undefined;
        }
      }

      const primaryProject = data.projects[0];
      const planName = primaryProject?.sustainabilityPlan || "Essential";
      const appUrl = getAppBaseUrl();
      const setupUrl = `${appUrl}/portal/definir-senha?token=${rawToken}`;

      const benefits = [
        "Acesso à Área do Cliente para abertura e triagem de chamados",
        "Visualização de faturas e pagamentos com liquidação imediata",
        "Acompanhamento de SLAs contratuais em tempo real",
      ];

      const htmlContent = renderWelcomeEmailHtml({
        clientName: data.fullName,
        setupUrl,
        userEmail: data.primaryEmail,
        projectName: primaryProject?.name || "Ambiente Digital",
        planName: planName,
        planBenefits: benefits,
        contractSignUrl,
      });

      console.log(`[Resend Dispatch] Enviando convite seguro de boas-vindas para: ${data.primaryEmail}...`);

      const emailData = await sendTransactionalEmail({
        from: "MindSite <contato@mindsite.com.br>",
        to: data.primaryEmail,
        subject: WELCOME_EMAIL_SUBJECT,
        html: htmlContent,
      });

      console.log("✅ [Resend Success] E-mail despachado! ID:", emailData?.id);
    } catch (mailError: unknown) {
      const message = mailError instanceof Error ? mailError.message : "Erro desconhecido";
      console.error("❌ [Resend Exception]:", message);
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    return { success: true, userId };
  } catch (err: unknown) {
    if (createdAuthUserId) {
      await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    const message = err instanceof Error ? err.message : "Erro ao cadastrar cliente";
    return { success: false, error: message };
  }
}

// 2. Buscar Lista com Serialização Limpa (Sem classes Decimal)
export async function getClientsListAction(query?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    throw new Error("Acesso não autorizado.");
  }

  const rawClients = await prisma.user.findMany({
    where: {
      role: UserRole.CLIENT,
      ...(query
        ? {
            OR: [
              { fullName: { contains: query, mode: "insensitive" } },
              { companyName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { document: { contains: query, mode: "insensitive" } },
              { projects: { some: { name: { contains: query, mode: "insensitive" } } } },
              { invoices: { some: { invoiceNumber: { contains: query, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
    include: {
      projects: {
        include: {
          contracts: {
            include: {
              installments: {
                include: {
                  invoiceItem: {
                    include: {
                      invoice: {
                        select: { invoiceNumber: true },
                      },
                    },
                  },
                },
                orderBy: { scheduledDate: "asc" },
              },
            },
          },
        },
      },
      invoices: {
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Mapeia todas as instâncias de Decimal explicitamente para Number
  return rawClients.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    companyName: c.companyName,
    email: c.email,
    secondaryEmail: c.secondaryEmail,
    phone: c.phone,
    document: c.document,
    address: c.address,
    projects: c.projects.map((p) => ({
      id: p.id,
      name: p.name,
      domain: p.domain,
      description: p.description,
      contracts: p.contracts.map((con) => ({
        id: con.id,
        title: con.title,
        contractType: con.contractType,
        status: con.status,
        totalAmount: Number(con.totalAmount),
        paidAmount: Number(con.paidAmount),
        startDate: con.startDate ? con.startDate.toISOString() : null,
        endDate: con.endDate ? con.endDate.toISOString() : null,
        autentiqueDocId: con.autentiqueDocId,
        installments: con.installments.map((ins) => ({
          id: ins.id,
          installmentNumber: ins.installmentNumber,
          amount: Number(ins.amount),
          scheduledDate: ins.scheduledDate.toISOString(),
          status: ins.status,
          description: ins.description,
          invoiceNumber: ins.invoiceItem?.invoice?.invoiceNumber || null,
        })),
      })),
    })),
    invoices: c.invoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      status: inv.status,
      totalAmount: Number(inv.totalAmount),
    })),
    pendingInvoicesCount: c.invoices.filter((inv) => inv.status === "PENDING" || inv.status === "OVERDUE").length,
  }));
}

// 3. Buscar Cliente Único Serializado (Sem classes Decimal)
export async function getClientByIdAction(clientId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    throw new Error("Acesso não autorizado.");
  }

  const c = await prisma.user.findUnique({
    where: { id: clientId },
    include: {
      projects: {
        include: {
          contracts: {
            include: {
              installments: {
                include: {
                  invoiceItem: {
                    include: {
                      invoice: {
                        select: {
                          id: true,
                          invoiceNumber: true,
                          status: true,
                        },
                      },
                    },
                  },
                },
                orderBy: { scheduledDate: "asc" },
              },
            },
          },
        },
      },
      invoices: {
        orderBy: { dueDate: "desc" },
        select: {
          id: true,
          invoiceNumber: true,
          billingMonth: true,
          isStandalone: true,
          dueDate: true,
          totalAmount: true,
          status: true,
          paidAt: true,
          receiptUrl: true,
          asaasPaymentId: true,
          billingType: true,
          checkoutUrl: true,
          gatewayInvoiceUrl: true,
          bankSlipUrl: true,
          boletoBarcode: true,
          items: {
            select: {
              id: true,
              description: true,
              amount: true,
            },
          },
        },
      },
      pendingCharges: {
        orderBy: { createdAt: "desc" },
        include: {
          project: {
            select: { id: true, name: true },
          },
          invoiceItem: {
            select: {
              invoice: {
                select: { invoiceNumber: true },
              },
            },
          },
        },
      },
    },
  });

  if (!c) return null;

  const nextCyclePreview = await getClientNextCyclePreview(c.id).catch(() => null);

  return {
    id: c.id,
    fullName: c.fullName,
    companyName: c.companyName,
    email: c.email,
    secondaryEmail: c.secondaryEmail,
    phone: c.phone,
    document: c.document,
    address: c.address,
    billingDay: clampBillingDay(c.billingDay),
    autentiqueDocId:
      c.autentiqueDocId ||
      c.projects.flatMap((p) => p.contracts).find((con) => con.autentiqueDocId)?.autentiqueDocId ||
      "",
    projects: c.projects.map((p) => ({
      id: p.id,
      name: p.name,
      domain: p.domain,
      description: p.description,
      contracts: p.contracts.map((con) => ({
        id: con.id,
        title: con.title,
        contractType: con.contractType,
        status: con.status,
        totalAmount: Number(con.totalAmount),
        paidAmount: Number(con.paidAmount),
        startDate: con.startDate ? con.startDate.toISOString() : null,
        endDate: con.endDate ? con.endDate.toISOString() : null,
        autentiqueDocId: con.autentiqueDocId,
        installments: con.installments.map((ins) => ({
          id: ins.id,
          installmentNumber: ins.installmentNumber,
          amount: Number(ins.amount),
          scheduledDate: ins.scheduledDate.toISOString(),
          billingMonth: ins.billingMonth || getBillingMonthFromDate(ins.scheduledDate),
          status: ins.status,
          description: ins.description,
          invoiceNumber: ins.invoiceItem?.invoice?.invoiceNumber || null,
          invoiceStatus: ins.invoiceItem?.invoice?.status || null,
        })),
      })),
    })),
    invoices: (c.invoices || []).map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      billingMonth: inv.billingMonth,
      isStandalone: inv.isStandalone,
      dueDate: inv.dueDate.toISOString(),
      totalAmount: Number(inv.totalAmount),
      status: inv.status,
      paidAt: inv.paidAt?.toISOString() || null,
      receiptUrl: inv.receiptUrl,
      asaasPaymentId: inv.asaasPaymentId,
      billingType: inv.billingType,
      checkoutUrl: inv.checkoutUrl || inv.gatewayInvoiceUrl,
      gatewayInvoiceUrl: inv.checkoutUrl || inv.gatewayInvoiceUrl,
      bankSlipUrl: inv.bankSlipUrl,
      boletoBarcode: inv.boletoBarcode,
      items: (inv.items || []).map((it) => ({
        id: it.id,
        description: it.description,
        amount: Number(it.amount),
      })),
    })),
    pendingCharges: (c.pendingCharges || []).map((pc) => ({
      id: pc.id,
      description: pc.description,
      amount: Number(pc.amount),
      billingMonth: pc.billingMonth,
      status: pc.status,
      projectId: pc.projectId,
      projectName: pc.project?.name || null,
      invoiceNumber: pc.invoiceItem?.invoice?.invoiceNumber || null,
      createdAt: pc.createdAt.toISOString(),
    })),
    nextCyclePreview: nextCyclePreview
      ? {
          billingMonth: nextCyclePreview.billingMonth,
          dueDate: nextCyclePreview.dueDate.toISOString(),
          billingDay: nextCyclePreview.billingDay,
          totalAmount: nextCyclePreview.totalAmount,
          items: nextCyclePreview.items,
        }
      : null,
  };
}

// 4. Atualizar Dados Cadastrais com Mapeamento Fidedigno e E-mail Automático de Assinatura Digital Autentique
export async function updateClientAction(clientId: string, data: Partial<ClientDTO>) {
  await assertAdminUser();

  try {
    const existingClient = await prisma.user.findUnique({
      where: { id: clientId },
      include: {
        projects: {
          include: {
            contracts: true,
          },
        },
      },
    });

    if (!existingClient) {
      return { success: false, error: "Cliente não localizado." };
    }

    const existingContractDocId =
      existingClient.projects
        .flatMap((p) => p.contracts)
        .find((c) => c.autentiqueDocId)?.autentiqueDocId || "";
    const previousDocId = (existingClient.autentiqueDocId || existingContractDocId || "").trim();
    const newDocId = (data.autentiqueDocId || "").trim();
    const previousBillingDay = clampBillingDay(existingClient.billingDay);
    const nextBillingDay =
      data.billingDay !== undefined
        ? clampBillingDay(data.billingDay)
        : previousBillingDay;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: clientId },
        data: {
          fullName: data.fullName,
          companyName: data.companyName,
          secondaryEmail: data.secondaryEmail || null,
          phone: data.phone || null,
          document: data.document || null,
          address: data.address || null,
          billingDay: nextBillingDay,
          autentiqueDocId: newDocId || null,
        },
      });

      if (data.autentiqueDocId !== undefined) {
        await tx.contract.updateMany({
          where: { userId: clientId },
          data: { autentiqueDocId: newDocId || null },
        });
      }

      // Se billingDay mudou, sincroniza scheduledDate de todas as ContractInstallment SCHEDULED do cliente
      if (nextBillingDay !== previousBillingDay) {
        const scheduledInstallments = await tx.contractInstallment.findMany({
          where: {
            status: "SCHEDULED",
            contract: { userId: clientId },
          },
          select: {
            id: true,
            billingMonth: true,
            scheduledDate: true,
          },
        });

        for (const inst of scheduledInstallments) {
          const month =
            inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate);
          await tx.contractInstallment.update({
            where: { id: inst.id },
            data: {
              billingMonth: month,
              scheduledDate: getBillingDateForMonth(month, nextBillingDay),
            },
          });
        }
      }
    });

    // Dispara e-mail automático de assinatura digital caso autentiqueDocId seja novo ou alterado
    if (newDocId.length > 0 && newDocId !== previousDocId && existingClient.email) {
      try {
        const autentiqueDoc = await getAutentiqueDocument(newDocId, {
          clientEmail: existingClient.email,
        });
        const signUrl = autentiqueDoc?.signUrl || null;

        if (!signUrl) {
          console.warn(
            `[Autentique Signature Email] Link de assinatura ainda indisponível para documento ${newDocId}. E-mail não enviado para evitar link quebrado.`
          );
        } else {
          const clientName =
            data.fullName ||
            existingClient.fullName ||
            data.companyName ||
            existingClient.companyName ||
            "Cliente";
          const projectName = existingClient.projects[0]?.name || "Projeto Digital MindSite";

          const html = renderContractSignatureEmailHtml({
            clientName,
            projectName,
            documentName: autentiqueDoc?.name || null,
            signUrl,
            portalUrl: `${getAppBaseUrl()}/portal/dashboard`,
          });

          const recipients = [existingClient.email];
          const secEmail = data.secondaryEmail ?? existingClient.secondaryEmail;
          if (secEmail && secEmail !== existingClient.email) {
            recipients.push(secEmail);
          }

          await sendTransactionalEmail({
            from: "MindSite <contato@mindsite.com.br>",
            to: recipients,
            subject: `Assinatura Digital Pendente: Contrato ${projectName} | MindSite`,
            html,
          });
        }
      } catch (mailErr: unknown) {
        console.error("[Autentique Signature Email] Erro ao enviar e-mail de assinatura:", mailErr);
      }
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${clientId}/edit`);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { success: false, error: message };
  }
}

// 5. Adicionar Novo Projeto a Cliente Existente
export async function addProjectToClientAction(clientId: string, proj: ProjectInputDTO) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  try {
    await prisma.$transaction(
      async (tx) => {
        const slug = `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).substring(7)}`;

        const createdProject = await tx.project.create({
          data: {
            name: proj.name,
            slug: slug,
            domain: proj.domain || null,
            description: proj.description || null,
            userId: clientId,
          },
        });

        const clientOwner = await tx.user.findUnique({
          where: { id: clientId },
          select: { billingDay: true },
        });
        const safeBillingDay = clampBillingDay(clientOwner?.billingDay);

        if (proj.setupAmount > 0) {
          const setupContract = await tx.contract.create({
            data: {
              title: `Setup & Implantação - ${proj.name}`,
              contractType: ContractType.PROJECT_DEV,
              totalAmount: proj.setupAmount,
              userId: clientId,
              projectId: createdProject.id,
            },
          });

          for (let i = 0; i < proj.installments.length; i++) {
            const inst = proj.installments[i];
            const instBillingMonth =
              inst.billingMonth && /^\d{4}-\d{2}$/.test(inst.billingMonth)
                ? inst.billingMonth
                : getBillingMonthFromDate(parseLocalDate(inst.scheduledDate));
            const instScheduledDate = inst.scheduledDate
              ? parseLocalDate(inst.scheduledDate)
              : getBillingDateForMonth(instBillingMonth, safeBillingDay);
            await tx.contractInstallment.create({
              data: {
                installmentNumber: i + 1,
                amount: inst.amount,
                scheduledDate: instScheduledDate,
                billingMonth: instBillingMonth,
                description: inst.description || `Parcela ${i + 1}`,
                contractId: setupContract.id,
              },
            });
          }
        }

        if (proj.sustainabilityPlan !== "NONE") {
          let planPrice = 100;
          let planTitle = "Plano Essential";

          if (proj.sustainabilityPlan === "DEVELOPMENT") {
            planPrice = 300;
            planTitle = "Plano Development";
          } else if (proj.sustainabilityPlan === "ADVANCED") {
            planPrice = 700;
            planTitle = "Plano Advanced";
          } else if (proj.sustainabilityPlan === "CUSTOM") {
            planPrice = Number(proj.customPlanAmount) || 0;
            planTitle = `Plano Customizado (R$ ${planPrice.toFixed(2)})`;
          }

          await tx.contract.create({
            data: {
              title: `Sustentação Mensal - ${planTitle} (${proj.name})`,
              contractType: ContractType.SUSTAINABILITY,
              totalAmount: planPrice,
              startDate: proj.sustainabilityStartDate ? parseLocalDate(proj.sustainabilityStartDate) : new Date(),
              userId: clientId,
              projectId: createdProject.id,
            },
          });
        }
      },
      { timeout: 15000 }
    );

    // Disparo oficial da notificação comercial por e-mail para o cliente
    try {
      const clientUser = await prisma.user.findUnique({
        where: { id: clientId },
        select: { fullName: true, companyName: true, email: true, secondaryEmail: true },
      });

      if (clientUser?.email) {
        const recipients = [clientUser.email, clientUser.secondaryEmail].filter(Boolean) as string[];
        let sustAmount = 100;
        if (proj.sustainabilityPlan === "DEVELOPMENT") sustAmount = 300;
        else if (proj.sustainabilityPlan === "ADVANCED") sustAmount = 700;
        else if (proj.sustainabilityPlan === "CUSTOM") sustAmount = Number(proj.customPlanAmount) || 0;

        const emailHtml = renderNewProjectNotificationEmailHtml({
          clientName: clientUser.fullName || clientUser.companyName || "Cliente",
          projectName: proj.name,
          domain: proj.domain,
          description: proj.description,
          setupAmount: proj.setupAmount,
          installments: proj.installments.map((inst, idx) => ({
            installmentNumber: idx + 1,
            scheduledDate: inst.scheduledDate,
            amount: Number(inst.amount) || 0,
            description: inst.description || `Parcela 0${idx + 1}`,
          })),
          sustainabilityPlan: proj.sustainabilityPlan,
          sustainabilityAmount: sustAmount,
          sustainabilityStartDate: proj.sustainabilityStartDate,
          portalUrl: `${getAppBaseUrl()}/portal/dashboard`,
        });

        await sendTransactionalEmail({
          from: "MindSite <no-reply@mindsite.com.br>",
          to: recipients,
          subject: `Novo Projeto Registrado na sua Conta: ${proj.name} | MindSite`,
          html: emailHtml,
        });
      }
    } catch (mailErr: unknown) {
      console.error("[Email New Project] Falha ao disparar e-mail de novo projeto:", mailErr);
    }

    revalidatePath(`/admin/clients/${clientId}/edit`);
    revalidatePath("/admin/clients");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { success: false, error: message };
  }
}

// Alias de compatibilidade para criação de projeto
export async function createProjectAction(clientId: string, proj: ProjectInputDTO) {
  return addProjectToClientAction(clientId, proj);
}

// 6. Baixa Manual de Parcela (com Data Efetiva Retroativa e Método de Pagamento)
export async function settleInstallmentManuallyAction(
  installmentId: string,
  options?: {
    paymentDate?: string;
    paymentMethod?: PaymentMethod;
  }
) {
  try {
    await assertAdminUser();

    const installment = await prisma.contractInstallment.findUnique({
      where: { id: installmentId },
      include: {
        contract: {
          include: {
            project: true,
          },
        },
      },
    });

    if (!installment) {
      return { success: false, error: "Parcela não encontrada." };
    }

    if (installment.status === "PAID") {
      return { success: true, message: "Esta parcela já estava liquidada." };
    }

    const paidAtDate = options?.paymentDate
      ? parseLocalDate(options.paymentDate)
      : new Date();
    const paymentMethod: PaymentMethod = options?.paymentMethod || "MANUAL_TRANSFER";

    await prisma.$transaction(async (tx) => {
      // 1. Atualizar a parcela para PAID
      await tx.contractInstallment.update({
        where: { id: installmentId },
        data: { status: "PAID" },
      });

      // 2. Incrementar o saldo pago no contrato
      await tx.contract.update({
        where: { id: installment.contractId },
        data: { paidAmount: { increment: installment.amount } },
      });

      // 3. Se já possui InvoiceItem vinculada, liquida a Invoice correspondente com paidAt retroativo
      let settledExistingInvoice = false;
      if (installment.invoiceItemId) {
        const invItem = await tx.invoiceItem.findUnique({
          where: { id: installment.invoiceItemId },
        });

        if (invItem?.invoiceId) {
          await tx.invoice.update({
            where: { id: invItem.invoiceId },
            data: {
              status: "PAID",
              paidAt: paidAtDate,
              paymentMethod,
            },
          });
          settledExistingInvoice = true;
        }
      }

      // 4. Caso ainda não exista Invoice vinculada à parcela, cria uma Invoice liquidada com paidAt
      // para que o gráfico de Receita Realizada contabilize o mês exato do pagamento retroativo
      if (!settledExistingInvoice) {
        const generatedInvoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
        const createdInvoice = await tx.invoice.create({
          data: {
            invoiceNumber: generatedInvoiceNumber,
            dueDate: installment.scheduledDate,
            totalAmount: installment.amount,
            status: "PAID",
            paidAt: paidAtDate,
            paymentMethod,
            userId: installment.contract.userId,
            items: {
              create: [
                {
                  description: `${
                    installment.description || `Parcela ${installment.installmentNumber}`
                  } (${installment.contract.project?.name || "Setup"})`,
                  amount: installment.amount,
                },
              ],
            },
          },
          select: {
            id: true,
            items: { select: { id: true } },
          },
        });

        if (createdInvoice.items[0]) {
          await tx.contractInstallment.update({
            where: { id: installmentId },
            data: { invoiceItemId: createdInvoice.items[0].id },
          });
        }
      }
    });

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${installment.contract.userId}/edit`);
    revalidatePath("/portal/dashboard");
    return { success: true, message: "Parcela baixada com sucesso!" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { success: false, error: message };
  }
}

// Alias para padronização de nomenclatura
export async function markInstallmentPaidAction(
  installmentId: string,
  options?: { paymentDate?: string; paymentMethod?: PaymentMethod }
) {
  return settleInstallmentManuallyAction(installmentId, options);
}

// 6.1. Baixa Manual de Fatura Emitida (com Data Retroativa e Método de Pagamento)
export async function settleInvoiceManuallyAction(input: {
  invoiceId: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
}) {
  try {
    await assertAdminUser();

    if (!input.invoiceId) {
      return { success: false, error: "Identificador da fatura é obrigatório." };
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: input.invoiceId },
      include: {
        items: {
          include: {
            installment: true,
          },
        },
      },
    });

    if (!invoice) {
      return { success: false, error: "Fatura não encontrada." };
    }

    if (invoice.status === "PAID") {
      return { success: true, message: "Esta fatura já estava liquidada." };
    }

    const paidAtDate = input.paymentDate ? parseLocalDate(input.paymentDate) : new Date();

    await prisma.$transaction(async (tx) => {
      // 1. Atualiza Invoice para PAID
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          status: "PAID",
          paidAt: paidAtDate,
          paymentMethod: input.paymentMethod,
        },
      });

      // 2. Atualiza todas as ContractInstallment e PendingCharge vinculadas aos InvoiceItem da fatura para PAID
      const itemIds = invoice.items.map((it) => it.id);
      if (itemIds.length > 0) {
        await tx.contractInstallment.updateMany({
          where: {
            invoiceItemId: { in: itemIds },
          },
          data: { status: "PAID" },
        });
        await tx.pendingCharge.updateMany({
          where: {
            invoiceItemId: { in: itemIds },
          },
          data: { status: "PAID" },
        });
      }

      // 3. Incrementa Contract.paidAmount nos contratos impactados
      for (const item of invoice.items) {
        if (item.installment?.contractId && item.installment.status !== "PAID") {
          await tx.contract.update({
            where: { id: item.installment.contractId },
            data: { paidAmount: { increment: item.amount } },
          });
        }
      }
    });

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${invoice.userId}/edit`);
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: `Fatura #${invoice.invoiceNumber} baixada com sucesso!`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao baixar fatura manualmente.";
    return { success: false, error: message };
  }
}

// 6.2. Reenviar E-mail de Fatura Emitida
export async function resendInvoiceEmailAction(invoiceId: string) {
  try {
    await assertAdminUser();

    if (!invoiceId) {
      return { success: false, error: "Identificador da fatura é obrigatório." };
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        user: true,
        items: true,
      },
    });

    if (!invoice) {
      return { success: false, error: "Fatura não encontrada." };
    }

    if (!invoice.user?.email) {
      return { success: false, error: "Cliente não possui e-mail cadastrado." };
    }

    const portalPaymentUrl = `${getAppBaseUrl()}/portal/dashboard?aba=faturas`;
    let bankSlipUrl = invoice.bankSlipUrl;
    let boletoBarcode = invoice.boletoBarcode;
    let pixCopyPaste = invoice.pixCopyPaste;

    const needsAsaasGeneration = !invoice.asaasPaymentId;

    if (needsAsaasGeneration) {
      const asaasCustomerId = await ensureAsaasCustomer(invoice.user);
      const billingType: AsaasBillingType = "BOLETO";

      const asaasPayment = await createAsaasPayment({
        customer: asaasCustomerId,
        billingType,
        value: Number(invoice.totalAmount),
        dueDate: invoice.dueDate,
        description:
          invoice.items.map((it) => it.description).join(" | ") ||
          `Fatura #${invoice.invoiceNumber}`,
        externalReference: invoice.invoiceNumber,
      });

      bankSlipUrl = asaasPayment.bankSlipUrl;
      boletoBarcode = asaasPayment.boletoBarcode;
      pixCopyPaste = asaasPayment.pixCopyPaste;

      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          asaasPaymentId: asaasPayment.asaasPaymentId,
          billingType,
          checkoutUrl: portalPaymentUrl,
          gatewayInvoiceUrl: portalPaymentUrl,
          bankSlipUrl,
          boletoBarcode,
          pixQrCode: asaasPayment.pixQrCode,
          pixCopyPaste,
        },
      });
    }

    const dueDateFormatted = new Date(invoice.dueDate).toLocaleDateString("pt-BR", {
      timeZone: "America/Sao_Paulo",
    });
    const totalNum = Number(invoice.totalAmount);

    const emailHtml = renderInvoiceEmailHtml({
      clientName: invoice.user.fullName || invoice.user.companyName || "Cliente",
      invoiceNumber: invoice.invoiceNumber,
      totalAmount: totalNum,
      dueDate: dueDateFormatted,
      items: invoice.items.map((it) => ({
        description: it.description,
        amount: Number(it.amount),
      })),
      paymentUrl: portalPaymentUrl,
      bankSlipUrl,
      boletoBarcode,
      pixCopyPaste: pixCopyPaste || undefined,
    });

    const recipients = [invoice.user.email];
    if (
      invoice.user.secondaryEmail &&
      invoice.user.secondaryEmail !== invoice.user.email
    ) {
      recipients.push(invoice.user.secondaryEmail);
    }

    await sendTransactionalEmail({
      from: "MindSite Financeiro <financeiro@mindsite.com.br>",
      to: recipients,
      subject: `Fatura Disponível: #${invoice.invoiceNumber} (R$ ${totalNum
        .toFixed(2)
        .replace(".", ",")})`,
      html: emailHtml,
    });

    revalidatePath(`/admin/clients/${invoice.userId}/edit`);
    return {
      success: true,
      message: `E-mail da fatura #${invoice.invoiceNumber} reenviado com sucesso!`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao reenviar e-mail da fatura.";
    return { success: false, error: message };
  }
}

// 6.3. Cancelar Fatura Aberta (e remover cobrança no Asaas de forma segura)
export async function cancelInvoiceAction(invoiceId: string) {
  try {
    await assertAdminUser();

    if (!invoiceId) {
      return { success: false, error: "Identificador da fatura é obrigatório." };
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: { select: { id: true } },
      },
    });

    if (!invoice) {
      return { success: false, error: "Fatura não encontrada." };
    }

    if (invoice.status === "PAID") {
      return {
        success: false,
        error: "Não é permitido cancelar uma fatura já liquidada.",
      };
    }

    if (invoice.asaasPaymentId) {
      await deleteAsaasPayment(invoice.asaasPaymentId);
    }

    await prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: "CANCELLED" },
      });

      const itemIds = invoice.items.map((it) => it.id);
      if (itemIds.length > 0) {
        await tx.contractInstallment.updateMany({
          where: {
            invoiceItemId: { in: itemIds },
            status: "BILLED",
          },
          data: {
            status: "SCHEDULED",
            invoiceItemId: null,
          },
        });
        await tx.pendingCharge.updateMany({
          where: {
            invoiceItemId: { in: itemIds },
            status: "BILLED",
          },
          data: {
            status: "PENDING",
            invoiceItemId: null,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: invoice.userId,
          action: "ADMIN_INVOICE_CANCELLED",
          details: {
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            asaasPaymentId: invoice.asaasPaymentId || null,
            timestamp: new Date().toISOString(),
          },
        },
      });
    });

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${invoice.userId}/edit`);
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: `Fatura #${invoice.invoiceNumber} cancelada com sucesso!`,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao cancelar fatura.";
    return { success: false, error: message };
  }
}

// 7. Adicionar Parcela Avulsa a Contrato Existente
export async function addInstallmentToContractAction(
  contractId: string,
  data: { amount: number; scheduledDate: string; description?: string }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  if (!data.amount || data.amount <= 0 || !data.scheduledDate) {
    return { success: false, error: "Valor e data da parcela são obrigatórios." };
  }

  try {
    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { installments: true },
    });

    if (!contract) {
      return { success: false, error: "Contrato não encontrado." };
    }

    const nextNumber =
      (contract.installments.length > 0
        ? Math.max(...contract.installments.map((i) => i.installmentNumber))
        : 0) + 1;

    const parsedScheduledDate = parseLocalDate(data.scheduledDate);
    const derivedBillingMonth = getBillingMonthFromDate(parsedScheduledDate);

    await prisma.$transaction([
      prisma.contractInstallment.create({
        data: {
          installmentNumber: nextNumber,
          amount: data.amount,
          scheduledDate: parsedScheduledDate,
          billingMonth: derivedBillingMonth,
          description: data.description?.trim() || `Parcela ${nextNumber}`,
          status: "SCHEDULED",
          contractId,
        },
      }),
      prisma.contract.update({
        where: { id: contractId },
        data: {
          totalAmount: { increment: data.amount },
        },
      }),
    ]);

    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${contract.userId}/edit`);
    revalidatePath("/admin/dashboard");
    return { success: true, message: "Parcela adicionada com sucesso!" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return { success: false, error: message };
  }
}

// 8. Redefinir Senha do Cliente pelo Dono
export async function resetClientPasswordAction(userId: string, newPassword: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  if (!newPassword || newPassword.length < 6) {
    return { success: false, error: "A senha deve ter no mínimo 6 caracteres." };
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.updateUserById(userId, {
    password: newPassword,
  });

  if (error) return { success: false, error: error.message };
  return { success: true, message: "Senha redefinida com sucesso!" };
}

// 8.1. Reenviar Link Seguro de Definição de Senha / Boas-Vindas (Validade 72h)
export async function resendClientAccessInviteAction(userId: string) {
  try {
    await assertAdminUser();

    if (!userId) {
      return { success: false, error: "Identificador do cliente é obrigatório." };
    }

    const clientUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        companyName: true,
        projects: {
          orderBy: { createdAt: "asc" },
          take: 1,
          select: {
            name: true,
            contracts: {
              where: { contractType: ContractType.SUSTAINABILITY },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { title: true },
            },
          },
        },
      },
    });

    if (!clientUser || !clientUser.email) {
      return { success: false, error: "Cliente não encontrado ou sem e-mail cadastrado." };
    }

    const { rawToken, tokenHash, expiresAt } = createPasswordSetupToken();

    await prisma.user.update({
      where: { id: clientUser.id },
      data: {
        passwordSetupToken: tokenHash,
        passwordSetupExpiresAt: expiresAt,
      },
    });

    const appUrl = getAppBaseUrl();
    const setupUrl = `${appUrl}/portal/definir-senha?token=${rawToken}`;
    const primaryProject = clientUser.projects[0];
    const sustTitle = primaryProject?.contracts[0]?.title || "";
    const planName = sustTitle.includes("Development")
      ? "Development"
      : sustTitle.includes("Advanced")
      ? "Advanced"
      : sustTitle.includes("Custom")
      ? "Customizado"
      : "Essential";

    const htmlContent = renderWelcomeEmailHtml({
      clientName: clientUser.fullName || clientUser.companyName || "Cliente",
      setupUrl,
      userEmail: clientUser.email,
      projectName: primaryProject?.name || "Ambiente Digital",
      planName,
      planBenefits: [
        "Acesso à Área do Cliente para abertura e triagem de chamados",
        "Visualização de faturas e pagamentos com liquidação imediata",
        "Acompanhamento de SLAs contratuais em tempo real",
      ],
    });

    await sendTransactionalEmail({
      from: "MindSite <contato@mindsite.com.br>",
      to: clientUser.email,
      subject: WELCOME_EMAIL_SUBJECT,
      html: htmlContent,
    });

    revalidatePath(`/admin/clients/${clientUser.id}/edit`);
    return {
      success: true,
      message: `Novo link de ativação (válido por 72h) enviado para ${clientUser.email}!`,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao reenviar link de acesso.";
    return { success: false, error: message };
  }
}

// 9. Editar Projeto (Nome, Domínio Oficial e Descrição)
export async function updateProjectAction(
  projectId: string,
  data: {
    name: string;
    domain?: string | null;
    description?: string | null;
  }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  if (!data.name || !data.name.trim()) {
    return { success: false, error: "O nome do projeto é obrigatório." };
  }

  try {
    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        name: data.name.trim(),
        domain: data.domain?.trim() || null,
        description: data.description?.trim() || null,
      },
      select: {
        id: true,
        userId: true,
        name: true,
        domain: true,
        description: true,
      },
    });

    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${project.userId}/edit`);
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      project,
      message: "Projeto atualizado com sucesso!",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar projeto.";
    return { success: false, error: message };
  }
}

// 10. Gerenciar Status do Contrato (Pausar Cobrança / Reativar / Encerrar)
export async function updateContractStatusAction(contractId: string, status: ContractStatus) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "ADMIN") {
    return { success: false, error: "Acesso não autorizado." };
  }

  try {
    const isEnded = status === "COMPLETED" || status === "CANCELLED";
    const contract = await prisma.contract.update({
      where: { id: contractId },
      data: {
        status,
        endDate: isEnded ? new Date() : status === "ACTIVE" ? null : undefined,
      },
      select: {
        id: true,
        userId: true,
        status: true,
        endDate: true,
      },
    });

    revalidatePath("/admin/clients");
    revalidatePath(`/admin/clients/${contract.userId}/edit`);
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      contract,
      message:
        status === "SUSPENDED"
          ? "Cobrança de sustentação pausada com sucesso!"
          : status === "ACTIVE"
          ? "Contrato de sustentação reativado com sucesso!"
          : "Contrato encerrado com sucesso!",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar status do contrato.";
    return { success: false, error: message };
  }
}

// 11. Atualizar Data de Vencimento de Parcela (ContractInstallment.scheduledDate)
export async function updateInstallmentDueDateAction(
  installmentId: string,
  newDateString: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    if (!installmentId || !newDateString) {
      return { success: false, error: "Identificador da parcela e nova data de vencimento são obrigatórios." };
    }

    const installment = await prisma.contractInstallment.findUnique({
      where: { id: installmentId },
      include: {
        contract: { select: { userId: true } },
        invoiceItem: {
          include: {
            invoice: {
              include: {
                items: {
                  include: {
                    installment: {
                      select: {
                        id: true,
                        scheduledDate: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!installment) {
      return { success: false, error: "Parcela não encontrada." };
    }

    if (installment.status === "PAID") {
      return {
        success: false,
        error: "Não é permitido alterar o vencimento de uma parcela já liquidada.",
      };
    }

    const parsedDate = parseLocalDate(newDateString);

    await prisma.$transaction(async (tx) => {
      await tx.contractInstallment.update({
        where: { id: installmentId },
        data: {
          scheduledDate: parsedDate,
          billingMonth: getBillingMonthFromDate(parsedDate),
        },
      });

      const linkedInvoice = installment.invoiceItem?.invoice;
      if (linkedInvoice && linkedInvoice.status !== "PAID") {
        const linkedInstallments = linkedInvoice.items
          .map((item) => item.installment)
          .filter((inst): inst is { id: string; scheduledDate: Date } => Boolean(inst));

        const isOnlyInstallment = linkedInstallments.length <= 1;

        const earliestBefore =
          linkedInstallments.length > 0
            ? linkedInstallments.reduce((min, curr) =>
                curr.scheduledDate.getTime() < min.scheduledDate.getTime() ? curr : min
              )
            : null;

        const isReferenceInstallment = earliestBefore?.id === installment.id;

        if (isOnlyInstallment || isReferenceInstallment) {
          const updatedDates = linkedInstallments.map((inst) =>
            inst.id === installment.id ? parsedDate : inst.scheduledDate
          );
          const nextInvoiceDueDate =
            updatedDates.length > 0
              ? updatedDates.reduce((min, curr) => (curr.getTime() < min.getTime() ? curr : min))
              : parsedDate;

          const isOverdue = isDateStrictlyOverdue(nextInvoiceDueDate);
          const nextInvoiceStatus: InvoiceStatus = isOverdue
            ? "OVERDUE"
            : linkedInvoice.status === "OVERDUE"
            ? "PENDING"
            : linkedInvoice.status;

          await tx.invoice.update({
            where: { id: linkedInvoice.id },
            data: {
              dueDate: nextInvoiceDueDate,
              status: nextInvoiceStatus,
            },
          });
        }
      }
    });

    revalidatePath("/admin/clients/[id]/edit", "page");
    revalidatePath(`/admin/clients/${installment.contract.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: "Vencimento da parcela atualizado com sucesso!",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar vencimento da parcela.";
    return { success: false, error: message };
  }
}

// 12. Atualizar Data de Vencimento de Fatura Emitida (Invoice.dueDate)
export async function updateInvoiceDueDateAction(
  invoiceId: string,
  newDateString: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    if (!invoiceId || !newDateString) {
      return { success: false, error: "Identificador da fatura e nova data de vencimento são obrigatórios." };
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: {
        id: true,
        userId: true,
        status: true,
      },
    });

    if (!invoice) {
      return { success: false, error: "Fatura não encontrada." };
    }

    if (invoice.status === "PAID") {
      return {
        success: false,
        error: "Não é permitido alterar o vencimento de uma fatura já paga.",
      };
    }

    const parsedDate = parseLocalDate(newDateString);
    const overdue = isDateStrictlyOverdue(parsedDate);

    const nextStatus: InvoiceStatus = overdue
      ? "OVERDUE"
      : invoice.status === "OVERDUE"
      ? "PENDING"
      : invoice.status;

    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        dueDate: parsedDate,
        status: nextStatus,
      },
    });

    revalidatePath("/admin/clients/[id]/edit", "page");
    revalidatePath(`/admin/clients/${invoice.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: "Vencimento da fatura atualizado com sucesso!",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar vencimento da fatura.";
    return { success: false, error: message };
  }
}

// 13. Atualizar Data de Início/Vigência da Sustentação (Contract.startDate)
export async function updateSustainabilityStartDateAction(
  contractId: string,
  newDateString: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    if (!contractId || !newDateString) {
      return { success: false, error: "Identificador do contrato e nova data de início são obrigatórios." };
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      select: {
        id: true,
        userId: true,
        contractType: true,
      },
    });

    if (!contract) {
      return { success: false, error: "Contrato não encontrado." };
    }

    if (contract.contractType !== ContractType.SUSTAINABILITY) {
      return {
        success: false,
        error: "Apenas contratos do tipo SUSTAINABILITY permitem alterar a data de início/vigência.",
      };
    }

    const parsedDate = parseLocalDate(newDateString);

    await prisma.contract.update({
      where: { id: contractId },
      data: {
        startDate: parsedDate,
      },
    });

    revalidatePath("/admin/clients/[id]/edit", "page");
    revalidatePath(`/admin/clients/${contract.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: "Data de início da sustentação atualizada com sucesso!",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar data de início da sustentação.";
    return { success: false, error: message };
  }
}

// 14. Adiar/Deslocar Início de Faturamento do Projeto (Sustentação + Parcelas SCHEDULED)
export async function shiftProjectBillingStartAction(
  projectId: string,
  newStartBillingMonth: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    if (!projectId || !/^\d{4}-\d{2}$/.test(newStartBillingMonth)) {
      return {
        success: false,
        error: "Informe um mês inicial válido no formato AAAA-MM.",
      };
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        user: { select: { id: true, billingDay: true } },
        contracts: {
          include: {
            installments: {
              where: { status: "SCHEDULED" },
              orderBy: { scheduledDate: "asc" },
            },
          },
        },
      },
    });

    if (!project) {
      return { success: false, error: "Projeto não encontrado." };
    }

    const billingDay = clampBillingDay(project.user.billingDay);
    const sustContracts = project.contracts.filter(
      (c) => c.contractType === ContractType.SUSTAINABILITY
    );
    const scheduledInstallments = project.contracts.flatMap((c) => c.installments);

    const candidateMonths: string[] = [];
    for (const sc of sustContracts) {
      candidateMonths.push(getBillingMonthFromDate(sc.startDate));
    }
    for (const inst of scheduledInstallments) {
      candidateMonths.push(
        inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate)
      );
    }

    if (candidateMonths.length === 0) {
      return {
        success: false,
        error: "Este projeto não possui sustentação nem parcelas agendadas para deslocar.",
      };
    }

    candidateMonths.sort();
    const referenceStartMonth = candidateMonths[0];
    const deltaMonths = diffBillingMonths(referenceStartMonth, newStartBillingMonth);

    if (deltaMonths === 0) {
      return {
        success: true,
        message: `O faturamento do projeto já inicia em ${formatBillingMonthBr(newStartBillingMonth)}.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      for (const sc of sustContracts) {
        const currentMonth = getBillingMonthFromDate(sc.startDate);
        const shiftedMonth = addMonthsToBillingMonth(currentMonth, deltaMonths);
        await tx.contract.update({
          where: { id: sc.id },
          data: {
            startDate: getBillingDateForMonth(shiftedMonth, billingDay),
          },
        });
      }

      for (const inst of scheduledInstallments) {
        const currentMonth =
          inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate);
        const shiftedMonth = addMonthsToBillingMonth(currentMonth, deltaMonths);
        await tx.contractInstallment.update({
          where: { id: inst.id },
          data: {
            billingMonth: shiftedMonth,
            scheduledDate: getBillingDateForMonth(shiftedMonth, billingDay),
          },
        });
      }
    });

    revalidatePath(`/admin/clients/${project.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    const directionLabel =
      deltaMonths > 0
        ? `adiado em ${deltaMonths} mês(es)`
        : `antecipado em ${Math.abs(deltaMonths)} mês(es)`;

    return {
      success: true,
      message: `Início do projeto "${project.name}" ${directionLabel} para ${formatBillingMonthBr(
        newStartBillingMonth
      )} (vencimento dia ${billingDay}).`,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao deslocar início do projeto.";
    return { success: false, error: message };
  }
}

// 15. Adicionar Lançamento Avulso para Próxima Fatura Mensal (PendingCharge)
export async function addPendingChargeAction(input: {
  userId: string;
  description: string;
  amount: number;
  billingMonth?: string | null;
  projectId?: string | null;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    const cleanDesc = (input.description || "").trim();
    const numericAmount = Number(input.amount);
    const cleanMonth =
      input.billingMonth && /^\d{4}-\d{2}$/.test(input.billingMonth.trim())
        ? input.billingMonth.trim()
        : null;

    if (!input.userId || !cleanDesc) {
      return {
        success: false,
        error: "Cliente e descrição do lançamento são obrigatórios.",
      };
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return {
        success: false,
        error: "Informe um valor maior que zero para o lançamento.",
      };
    }

    await prisma.pendingCharge.create({
      data: {
        userId: input.userId,
        projectId: input.projectId || null,
        description: cleanDesc,
        amount: Number(numericAmount.toFixed(2)),
        billingMonth: cleanMonth,
        status: "PENDING",
      },
    });

    revalidatePath(`/admin/clients/${input.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return {
      success: true,
      message: cleanMonth
        ? `Lançamento agendado para a fatura de ${formatBillingMonthBr(cleanMonth)}.`
        : "Lançamento adicionado para a próxima fatura mensal aberta.",
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao criar lançamento na fatura.";
    return { success: false, error: message };
  }
}

// 16. Remover Lançamento Avulso Pendente (somente se ainda não faturado)
export async function deletePendingChargeAction(
  chargeId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    await assertAdminUser();

    if (!chargeId) {
      return { success: false, error: "Identificador do lançamento é obrigatório." };
    }

    const charge = await prisma.pendingCharge.findUnique({
      where: { id: chargeId },
      select: { id: true, userId: true, status: true, invoiceItemId: true },
    });

    if (!charge) {
      return { success: false, error: "Lançamento não encontrado." };
    }

    if (charge.status !== "PENDING" || charge.invoiceItemId) {
      return {
        success: false,
        error: "Somente lançamentos ainda não faturados (PENDING) podem ser removidos.",
      };
    }

    await prisma.pendingCharge.delete({
      where: { id: charge.id },
    });

    revalidatePath(`/admin/clients/${charge.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    return { success: true, message: "Lançamento removido com sucesso." };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao remover lançamento.";
    return { success: false, error: message };
  }
}

// 17. Fechar Fatura Mensal Consolidada do Cliente Agora (Motor Único)
export async function closeMonthlyInvoiceAction(input: {
  userId: string;
  billingMonth: string;
  sendEmail?: boolean;
}): Promise<{
  success: boolean;
  invoiceNumber?: string;
  message?: string;
  error?: string;
}> {
  try {
    await assertAdminUser();

    if (!input.userId || !/^\d{4}-\d{2}$/.test(input.billingMonth)) {
      return {
        success: false,
        error: "Informe um mês de competência válido (AAAA-MM).",
      };
    }

    const result = await closeMonthlyInvoiceForClient({
      userId: input.userId,
      billingMonth: input.billingMonth,
      sendEmail: input.sendEmail ?? true,
    });

    revalidatePath(`/admin/clients/${input.userId}/edit`);
    revalidatePath("/admin/clients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/portal/dashboard");

    if (result.skipped) {
      if (result.reason === "ALREADY_EXISTS") {
        return {
          success: false,
          error: `Já existe uma fatura mensal consolidada para ${formatBillingMonthBr(
            input.billingMonth
          )} (#${result.invoiceNumber}). Cancele-a antes se precisar reemitir.`,
        };
      }
      if (result.reason === "NO_ITEMS") {
        return {
          success: false,
          error: `Nenhum item elegível (ou valor total inferior a R$ 5,00) encontrado para ${formatBillingMonthBr(
            input.billingMonth
          )}.`,
        };
      }
      return { success: false, error: "Cliente não encontrado." };
    }

    return {
      success: true,
      invoiceNumber: result.invoiceNumber,
      message: `Fatura consolidada #${result.invoiceNumber} (${formatBillingMonthBr(
        result.billingMonth
      )}) fechada no valor de R$ ${result.totalAmount.toFixed(2).replace(".", ",")} com ${
        result.itemsCount
      } item(ns).`,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao fechar fatura mensal consolidada.";
    return { success: false, error: message };
  }
}
