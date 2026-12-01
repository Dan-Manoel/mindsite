import { getAppBaseUrl } from "@/lib/utils";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export interface BlogDigestArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  publishedAt: string;
  url: string;
  coverImageUrl?: string;
}

export function resolveBlogEmailAssetUrl(
  pathOrUrl: string | undefined,
  baseUrl: string = getAppBaseUrl()
): string | undefined {
  const clean = (pathOrUrl || "").trim();
  if (!clean) return undefined;
  if (/^https?:\/\//i.test(clean)) return clean;
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const cleanPath = clean.startsWith("/") ? clean : `/${clean}`;
  return `${cleanBase}${cleanPath}`;
}

export interface BlogDigestEmailProps {
  clientName: string;
  customIntro?: string;
  articles: BlogDigestArticle[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getFirstName(fullName: string): string {
  const trimmed = (fullName || "").trim();
  if (!trimmed) return "Cliente";
  return trimmed.split(/\s+/)[0] || "Cliente";
}

export function getBlogDigestSubject(articles: BlogDigestArticle[]): string {
  if (articles.length === 1) {
    return `MindSite // ${articles[0].title}`;
  }
  return `MindSite // Leituras recomendadas para o seu negócio (${articles.length} artigos)`;
}

export function renderBlogDigestEmailHtml(params: BlogDigestEmailProps): string {
  const appUrl = getAppBaseUrl();
  const blogUrl = `${appUrl}/blog`;
  const portalUrl = `${appUrl}/portal/dashboard`;
  const whatsappUrl = getWhatsAppUrl(
    "Olá! Li o conteúdo enviado pela MindSite e gostaria de conversar sobre o meu projeto."
  );

  const firstName = escapeHtml(getFirstName(params.clientName));
  const cleanIntro = params.customIntro?.trim();
  const introHtml = cleanIntro
    ? escapeHtml(cleanIntro).replace(/\r?\n/g, "<br />")
    : "Separamos leituras estratégicas do blog da MindSite sobre tecnologia, performance e decisões digitais para apoiar o crescimento do seu negócio.";

  const articlesHtml = params.articles
    .map((article) => {
      const articleUrl = article.url || `${appUrl}/blog/${article.slug}`;
      const coverUrl = resolveBlogEmailAssetUrl(article.coverImageUrl, appUrl);
      const coverBlock = coverUrl
        ? `
                <a href="${articleUrl}" target="_blank" rel="noopener noreferrer" style="display: block; text-decoration: none; margin-bottom: 16px;">
                  <img
                    class="article-cover-img"
                    src="${coverUrl}"
                    alt="${escapeHtml(article.title)}"
                    width="536"
                    style="display: block; width: 100%; max-width: 100%; height: 220px; object-fit: cover; border-radius: 8px; border: 0; outline: none; text-decoration: none; background-color: #EEEAE8;"
                  />
                </a>`
        : "";
      return `
      <tr>
        <td style="padding: 0 0 18px 0;">
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f9f7f7; border: 1px solid #e5e1df; border-left: 4px solid #002bba; border-radius: 8px;">
            <tr>
              <td style="padding: 20px 22px;">${coverBlock}
                <span style="display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #002bba; margin-bottom: 10px;">
                  ${escapeHtml(article.category)} · ${escapeHtml(article.readTime)} · ${escapeHtml(article.publishedAt)}
                </span>
                <h2 style="margin: 0 0 10px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 18px; line-height: 1.35; font-weight: 800; letter-spacing: -0.02em; color: #121212;">
                  ${escapeHtml(article.title)}
                </h2>
                <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.6; color: #4b5563;">
                  ${escapeHtml(article.excerpt)}
                </p>
                <a href="${articleUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #002bba; color: #ffffff; padding: 11px 18px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; border-radius: 6px;">
                  LER ARTIGO COMPLETO &nbsp;→
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(getBlogDigestSubject(params.articles))}</title>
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
      .article-cover-img {
        height: 170px !important;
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
                  src="https://mindsite.com.br/img/logo-email.png"
                  alt="MindSite"
                  width="56"
                  height="56"
                  style="display: block; width: 56px; height: 56px; max-width: 56px; border: 0; outline: none;"
                />
              </a>
            </td>
            <td class="header-badge-cell" align="right" valign="middle">
              <span style="display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace, sans-serif; font-size: 11px; font-weight: 700; color: #002bba; background-color: rgba(0, 43, 186, 0.08); border: 1px solid rgba(0, 43, 186, 0.25); padding: 6px 12px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap;">
                [ CONTEÚDO MINDSITE ]
              </span>
              <div style="font-family: 'JetBrains Mono', Consolas, monospace, sans-serif; font-size: 11px; color: #6b7280; margin-top: 6px; letter-spacing: 0.02em;">
                MINDSITE // BLOG EDITORIAL
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Saudação e Introdução -->
    <tr>
      <td class="card-padding" style="padding: 36px 32px 24px 32px; background-color: #ffffff;">
        <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 24px; line-height: 1.25; font-weight: 800; letter-spacing: -0.02em; color: #121212;">
          Olá, ${firstName},
        </h1>
        <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #4b5563;">
          ${introHtml}
        </p>
      </td>
    </tr>

    <!-- Lista de Artigos Selecionados -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 14px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0">
          ${articlesHtml}
        </table>
      </td>
    </tr>

    <!-- Atalhos Institucionais -->
    <tr>
      <td class="card-padding" style="padding: 0 32px 32px 32px; background-color: #ffffff;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border-top: 1px solid #ece8e6; padding-top: 20px;">
          <tr>
            <td style="font-size: 13px; line-height: 1.7; color: #6b7280;">
              <a href="${blogUrl}" target="_blank" rel="noopener noreferrer" style="color: #002bba; font-weight: 600; text-decoration: underline;">
                Explorar todos os artigos no blog
              </a>
              &nbsp;·&nbsp;
              <a href="${portalUrl}" target="_blank" rel="noopener noreferrer" style="color: #002bba; font-weight: 600; text-decoration: underline;">
                Acessar Portal do Cliente
              </a>
              &nbsp;·&nbsp;
              <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" style="color: #16a34a; font-weight: 600; text-decoration: underline;">
                Falar no WhatsApp
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Rodapé Corporativo -->
    <tr>
      <td class="card-padding" style="padding: 24px 32px; background-color: #f9f7f7; border-top: 1px solid #ece8e6; text-align: center;">
        <p style="margin: 0 0 6px 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; font-weight: 600; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em;">
          MindSite Agência Digital · CNPJ 19.725.535/0001-58
        </p>
        <p style="margin: 0; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; color: #6b7280;">
          Dúvidas? Responda a este e-mail ou escreva para <a href="mailto:contato@mindsite.com.br" style="color: #002bba; text-decoration: underline;">contato@mindsite.com.br</a>
        </p>
      </td>
    </tr>

  </table>
</body>
</html>
`;
}
