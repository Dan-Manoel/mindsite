"use server";

import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { hashPasswordSetupToken } from "@/lib/passwordSetup";
import { logAudit } from "@/lib/audit";

export async function signInWithEmail(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirectTo") as string) || "/portal/dashboard";

  if (!email || !password) {
    return { error: "Preencha o e-mail e a senha." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: "Credenciais inválidas. Verifique seu e-mail e senha." };
  }

  if (data.user) {
    // Sincroniza usuário na tabela relacional Prisma (Postgres)
    const role = (data.user.app_metadata?.role as UserRole) || UserRole.CLIENT;
    
    await prisma.user.upsert({
      where: { id: data.user.id },
      update: { email: data.user.email! },
      create: {
        id: data.user.id,
        email: data.user.email!,
        fullName: data.user.user_metadata?.full_name || null,
        role: role,
      },
    });

    if (role === "ADMIN") {
      redirect("/admin/dashboard");
    }
  }

  redirect(redirectTo);
}

export async function completePasswordSetupAction(formData: FormData) {
  const rawToken = String(formData.get("token") || "").trim();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!rawToken) {
    return { error: "Token de ativação ausente ou inválido." };
  }

  if (password.length < 8) {
    return { error: "A nova senha deve conter no mínimo 8 caracteres." };
  }

  if (password !== confirmPassword) {
    return { error: "As senhas informadas não coincidem." };
  }

  const tokenHash = hashPasswordSetupToken(rawToken);
  const now = new Date();

  const dbUser = await prisma.user.findFirst({
    where: {
      passwordSetupToken: tokenHash,
      passwordSetupExpiresAt: { gt: now },
    },
    select: {
      id: true,
      email: true,
      role: true,
      fullName: true,
      companyName: true,
    },
  });

  if (!dbUser) {
    return {
      error:
        "Este link de ativação expirou ou já foi utilizado. Solicite um novo link pelo WhatsApp.",
    };
  }

  // Preserva metadados existentes no Supabase Auth e desativa o modal first_login
  const { data: existingAuthData } = await supabaseAdmin.auth.admin.getUserById(
    dbUser.id
  );
  const existingMetadata = existingAuthData?.user?.user_metadata || {};

  // Define a nova senha utilizando exatamente o motor nativo de hash/sessão do Supabase Auth
  const { error: updateAuthError } = await supabaseAdmin.auth.admin.updateUserById(
    dbUser.id,
    {
      password,
      email_confirm: true,
      user_metadata: {
        ...existingMetadata,
        full_name: existingMetadata.full_name || dbUser.fullName || undefined,
        company_name: existingMetadata.company_name || dbUser.companyName || undefined,
        first_login: false,
      },
    }
  );

  if (updateAuthError) {
    console.error("[Password Setup] Erro ao atualizar senha no Supabase Auth:", updateAuthError.message);
    return {
      error: "Não foi possível salvar sua nova senha. Tente novamente em instantes.",
    };
  }

  // Invalida o token (uso único) no banco de dados
  await prisma.user.update({
    where: { id: dbUser.id },
    data: {
      passwordSetupToken: null,
      passwordSetupExpiresAt: null,
    },
  });

  // Registro de auditoria LGPD
  await logAudit(dbUser.id, "PASSWORD_CHANGE", {
    reason: "PASSWORD_SETUP_LINK",
    timestamp: new Date().toISOString(),
  }).catch(() => {});

  // Autentica o usuário automaticamente criando os cookies oficiais de sessão SSR
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: dbUser.email,
    password,
  });

  if (signInError) {
    console.error("[Password Setup] Senha salva, mas falha no auto-login:", signInError.message);
    redirect("/login");
  }

  if (dbUser.role === UserRole.ADMIN) {
    redirect("/admin/dashboard");
  }

  redirect("/portal/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
