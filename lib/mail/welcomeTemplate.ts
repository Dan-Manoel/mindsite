import { getAppBaseUrl } from "@/lib/utils";

export interface WelcomeEmailProps {
  clientName: string;
  setupUrl: string;
  userEmail: string;
  projectName: string;
  planName: string;
  planBenefits: string[];
  contractSignUrl?: string;
  blogArticleUrl?: string;
}

export const WELCOME_EMAIL_SUBJECT =
  "Bem-vindo(a) à MindSite // Ative seu acesso ao Portal do Cliente";

export function renderWelcomeEmailHtml(params: WelcomeEmailProps): string {
  const appUrl = getAppBaseUrl();
  const cleanContractSignUrl = params.contractSignUrl?.trim() || "";
  const blogArticleUrl =
    params.blogArticleUrl ||
    `${appUrl}/blog/do-inacessivel-ao-excesso-como-decidir-sobre-tecnologia`;

  const benefitsToRender =
    params.planBenefits && params.planBenefits.length > 0
      ? params.planBenefits
      : [
          "Acesso à Área do Cliente para abertura e triagem de chamados",
          "Visualização de faturas e pagamentos com liquidação imediata",
          "Acompanhamento de SLAs contratuais em tempo real",
        ];

  const benefitsList = benefitsToRender
    .map(
      (benefit) => `
      <tr>
        <td style="padding: 6px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.55; color: #374151;">
          <span style="color: #10b981; font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; margin-right: 10px;">✓</span>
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
  <title>${WELCOME_EMAIL_SUBJECT}</title>
  <style>
    @media only screen and (max-width: 480px) {
      .header-table td {
        display: block !important;
        width: 100% !important;
        text-align: center !important;
      }
      .header-badge-cell {
        padding-top: 14px !important;
        text-align: center !important;
      }
      .header-logo-cell {
        text-align: center !important;
      }
      .header-logo-cell img {
        margin: 0 auto !important;
      }
      .card-padding {
        padding-left: 22px !important;
        padding-right: 22px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 40px 16px; background-color: #EEEAE8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #121212;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2dedc; border-radius: 12px; overflow: hidden; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);">

    <!-- Header Responsivo -->
    <tr>
      <td class="card-padding" style="padding: 24px 32px; background-color: #f9f7f7; border-bottom: 1px solid #ece8e6;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="${appUrl}" target="_blank" style="text-decoration: none; display: inline-block;">
                <img
                  src="https://www.mindsite.com.br/img/logo-email.png"
                  alt="MindSite"
                  width="56"
                  height="56"
                  style="display: block; width: 56px; height: 56px; max-width: 56px; border: 0; outline: none;"
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace, sans-serif; font-size: 11px; font-weight: 700; color: #002bba; background-color: rgba(0, 43, 186, 0.08); border: 1px solid rgba(0, 43, 186, 0.25); padding: 6px 12px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap;">
                [ AMBIENTE ATIVADO ]
              </span>
              <div style="font-family: 'JetBrains Mono', Consolas, monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                MINDSITE // PORTAL DO CLIENTE
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Saudação e Boas-Vindas -->
    <tr>
      <td class="card-padding" style="padding: 36px 32px 24px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 26px; line-height: 1.2; font-weight: 800; letter-spacing: -0.025em; color: #121212;">
          Seu ambiente exclusivo na MindSite está ativo.
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
          Olá, <strong style="color: #121212;">${params.clientName}</strong>. Seja bem-vindo(a)! Ativamos o seu Portal do Cliente exclusivo para acompanhar o projeto <strong style="color: #121212;">${params.projectName}</strong>, abrir chamados técnicos com SLA e gerenciar suas faturas em um só lugar.
        </p>
      </td>
    </tr>

    <!-- Bloco de Acesso Seguro (Sem senha em texto puro) -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #e5e1df; border-left: 4px solid #002bba; border-radius: 8px;">
          <tr>
            <td style="padding: 20px 22px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #6b7280; margin-bottom: 12px;">
                // DADOS DE ACESSO AO PORTAL
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; color: #6b7280; width: 135px; vertical-align: top;">
                    E-MAIL CADASTRADO:
                  </td>
                  <td style="padding: 4px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; color: #121212; font-weight: 700; word-break: break-all;">
                    ${params.userEmail}
                  </td>
                </tr>
              </table>
              <p style="margin: 14px 0 0 0; font-size: 13px; line-height: 1.55; color: #4b5563;">
                Por segurança, não enviamos senhas por e-mail. Você define a sua própria senha diretamente no primeiro acesso através do botão abaixo (link exclusivo e de uso único, válido por <strong style="color: #121212;">72 horas</strong>).
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- CTA Principal -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 32px 32px; text-align: center; background-color: #ffffff;">
        <table border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto; width: 100%;">
          <tr>
            <td align="center">
              <a href="${params.setupUrl}" target="_blank" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 8px; text-align: center;">
                DEFINIR MINHA SENHA E ACESSAR &nbsp;→
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Recursos do Painel -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #ece8e6; padding-top: 22px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #121212; font-weight: 700; margin-bottom: 12px;">
                O QUE VOCÊ ENCONTRA NO PAINEL · PLANO <span style="color: #002bba;">${params.planName}</span>
              </span>
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                ${benefitsList}
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Contrato Digital (Condicional) -->
    ${
      cleanContractSignUrl
        ? `
    <tr>
      <td class="card-padding" style="padding: 0 32px 28px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f4f7ff; border: 1px solid #d5e0ff; border-radius: 8px;">
          <tr>
            <td style="padding: 20px 22px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #002bba; letter-spacing: 0.12em; margin-bottom: 8px;">
                // CONTRATO DIGITAL
              </span>
              <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 1.6; color: #374151;">
                Seu contrato de prestação de serviços já está disponível para assinatura eletrônica via Autentique.
              </p>
              <a href="${cleanContractSignUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #002bba; background-color: #ffffff; border: 1px solid #002bba; padding: 10px 16px; border-radius: 6px; text-decoration: none;">
                ASSINAR CONTRATO DIGITAL &nbsp;→
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
        : `
    <tr>
      <td class="card-padding" style="padding: 0 32px 24px 32px; background-color: #ffffff;">
        <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #6b7280;">
          Assim que o contrato digital for emitido, você receberá um e-mail dedicado com o link para assinatura eletrônica.
        </p>
      </td>
    </tr>`
    }

    <!-- Bloco Editorial: Leitura Recomendada -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 32px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #e5e1df; border-radius: 8px;">
          <tr>
            <td style="padding: 22px 24px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #002bba; margin-bottom: 10px;">
                // LEITURA RECOMENDADA
              </span>
              <h2 style="margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 17px; line-height: 1.35; font-weight: 700; color: #121212;">
                Do inacessível ao excesso: como decidir sobre tecnologia na sua empresa
              </h2>
              <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 1.6; color: #4b5563;">
                Enquanto estruturamos o seu projeto, separamos uma leitura essencial sobre os desafios atuais do empreendedor diante de tantas ferramentas e como tomar decisões digitais com segurança.
              </p>
              <a href="${blogArticleUrl}" target="_blank" style="display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #002bba; background-color: #ffffff; border: 1px solid #002bba; padding: 10px 16px; border-radius: 6px; text-decoration: none;">
                LER ARTIGO NO BLOG &nbsp;→
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Footer Corporativo -->
    <tr>
      <td class="card-padding" style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #ece8e6; text-align: center;">
        <p style="margin: 0 0 6px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital · CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; color: #6b7280;">
          Dúvidas? Responda a este e-mail ou fale com <a href="mailto:contato@mindsite.com.br" style="color: #002bba; text-decoration: underline;">contato@mindsite.com.br</a>
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}
