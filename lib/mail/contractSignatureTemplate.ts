import { getAppBaseUrl } from "@/lib/utils";

export interface ContractSignatureEmailProps {
  clientName: string;
  projectName: string;
  documentName?: string | null;
  signUrl: string;
  portalUrl?: string;
}

export function renderContractSignatureEmailHtml(
  params: ContractSignatureEmailProps
): string {
  const portalUrl = params.portalUrl || `${getAppBaseUrl()}/portal/dashboard`;
  const docTitle =
    params.documentName ||
    `Termo de Prestação de Serviços & Sustentação — ${params.projectName}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Assinatura Digital Pendente — MindSite</title>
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
<body style="margin: 0; padding: 40px 16px; background-color: #0a0a0c; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #f9f7f7;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 0 auto; background-color: #111114; border: 1px solid #1f1f24; border-radius: 6px; overflow: hidden;">
    
    <!-- Header Institucional MindSite -->
    <tr>
      <td style="padding: 24px 32px; background-color: #0d0d10; border-bottom: 1px solid #1f1f24;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="header-table" style="margin-bottom: 0;">
          <tr>
            <td class="header-logo-cell" align="left" valign="middle">
              <a href="https://www.mindsite.com.br" target="_blank" style="text-decoration: none; display: inline-block;">
                <img 
                  src="https://www.mindsite.com.br/img/logo-email.png" 
                  alt="MindSite" 
                  width="72" 
                  height="72" 
                  style="display: block; width: 72px; height: 72px; max-width: 72px; border: 0; outline: none;" 
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; font-weight: 700; color: #819ffe; background-color: rgba(0, 43, 186, 0.2); border: 1px solid rgba(129, 159, 254, 0.4); padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.05em; white-space: nowrap;">
                ASSINATURA DIGITAL PENDENTE
              </span>
              <div style="font-family: 'JetBrains Mono', monospace, sans-serif; font-size: 11px; color: #71717a; margin-top: 6px; letter-spacing: 0.02em;">
                AUTENTIQUE // MINDSITE
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Headline & Saudação -->
    <tr>
      <td style="padding: 36px 32px 24px 32px;">
        <h1 style="margin: 0 0 14px 0; font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 24px; line-height: 1.25; font-weight: 800; letter-spacing: -0.02em; color: #ffffff;">
          Seu contrato digital está disponível para assinatura
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #a1a1aa;">
          Olá, <strong style="color: #ffffff;">${params.clientName}</strong>. Disponibilizamos o documento oficial referente ao projeto <strong style="color: #ffffff;">${params.projectName}</strong> para coleta de assinatura digital com validade jurídica via Autentique.
        </p>
      </td>
    </tr>

    <!-- Card de Identificação do Documento -->
    <tr>
      <td style="padding: 0 32px 28px 32px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #0b0b0e; border: 1px solid #1f1f24; border-left: 3px solid #002bba; border-radius: 4px; margin-bottom: 28px;">
          <tr>
            <td style="padding: 20px;">
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: #819ffe; font-weight: 700; margin-bottom: 10px;">
                // FORMALIZAÇÃO CONTRATUAL
              </span>
              <div style="font-family: 'Manrope', sans-serif; font-size: 16px; font-weight: 700; color: #ffffff; margin-bottom: 6px;">
                ${docTitle}
              </div>
              <div style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; color: #a1a1aa;">
                Projeto Vinculado: <strong style="color: #ffffff;">${params.projectName}</strong>
              </div>
            </td>
          </tr>
        </table>

        <!-- Botão Principal CTA -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${params.signUrl}" target="_blank" rel="noopener noreferrer" style="display: block; width: 100%; box-sizing: border-box; background-color: #002bba; color: #ffffff; padding: 16px 24px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 4px; text-align: center;">
                ASSINAR CONTRATO DIGITALMENTE →
              </a>
            </td>
          </tr>
        </table>

        <!-- Atalho para o Portal do Cliente -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #1f1f24; padding-top: 20px;">
          <tr>
            <td>
              <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #819ffe; letter-spacing: 0.05em; margin-bottom: 10px;">
                ACESSO À ÁREA LOGADA
              </span>
              <p style="margin: 0 0 10px 0; font-size: 13px; color: #a1a1aa; line-height: 1.5;">
                Você também pode consultar o status da sua assinatura e baixar a via assinada a qualquer momento diretamente no seu painel:
              </p>
              <a href="${portalUrl}" target="_blank" rel="noopener noreferrer" style="font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; font-weight: 700; color: #819ffe; text-decoration: underline;">
                → Acessar Painel do Cliente (${portalUrl})
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td style="padding: 24px 32px; background-color: #0b0b0e; border-top: 1px solid #1f1f24; text-align: center;">
        <p style="margin: 0 0 6px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; color: #71717a; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital — CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; color: #52525b;">
          Dúvidas? Responda a este e-mail ou contate <a href="mailto:contato@mindsite.com.br" style="color: #819ffe; text-decoration: underline;">contato@mindsite.com.br</a>
        </p>
      </td>
    </tr>

  </table>
</body>
</html>`;
}
