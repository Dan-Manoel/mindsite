export const UTM_STORAGE_KEY = "mindsite_utms";

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
}

const UTM_KEYS: readonly (keyof UtmParams)[] = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
] as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

/**
 * Lê os parâmetros de atribuição (UTMs, gclid, fbclid) persistidos na sessão.
 */
export function getStoredUtmParams(): UtmParams {
  if (!isBrowser()) return {};

  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};

    const result: UtmParams = {};
    const record = parsed as Record<string, unknown>;
    for (const key of UTM_KEYS) {
      const value = record[key];
      if (typeof value === "string" && value.trim().length > 0) {
        result[key] = value.trim();
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Captura parâmetros UTM / Click IDs da URL atual e persiste em sessionStorage
 * sem sobrescrever valores já capturados por valores vazios durante navegação interna.
 */
export function captureUtmParams(): UtmParams {
  if (!isBrowser()) return {};

  const existing = getStoredUtmParams();

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const merged: UtmParams = { ...existing };
    let hasChanges = false;

    for (const key of UTM_KEYS) {
      const value = searchParams.get(key)?.trim();
      if (value && value.length > 0 && merged[key] !== value) {
        merged[key] = value;
        hasChanges = true;
      }
    }

    if (hasChanges) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
    }

    return merged;
  } catch {
    return existing;
  }
}

/**
 * Dispara evento de visualização de página no GA4 e Meta Pixel em navegações SPA.
 */
export function trackPageView(path: string, gaMeasurementId?: string): void {
  if (!isBrowser()) return;

  if (gaMeasurementId && typeof window.gtag === "function") {
    window.gtag("config", gaMeasurementId, {
      page_path: path,
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "PageView");
  }
}

/**
 * Rastreia cliques em CTAs do WhatsApp em diferentes pontos do funil.
 */
export function trackWhatsAppClick(location: string): void {
  if (!isBrowser()) return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "whatsapp_click", {
      event_category: "conversion",
      location,
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "Contact", {
      content_name: "WhatsApp",
      content_category: location,
    });
  }
}

/**
 * Rastreia cliques em cards da vitrine para testar um modelo ao vivo.
 */
export function trackTemplateView(
  slug: string,
  name: string,
  category: string,
): void {
  if (!isBrowser()) return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "view_template_demo", {
      template_slug: slug,
      template_name: name,
      template_category: category,
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "ViewContent", {
      content_name: name,
      content_category: category,
      content_ids: [slug],
      content_type: "template",
    });
  }
}

/**
 * Rastreia clique no CTA "Contratar este Template" na barra superior do preview ao vivo.
 */
export function trackTemplateHireClick(slug: string, name: string): void {
  if (!isBrowser()) return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "select_template_cta", {
      template_slug: slug,
      template_name: name,
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "InitiateCheckout", {
      content_name: name,
      content_ids: [slug],
    });
  }
}

/**
 * Rastreia conversão concluída do formulário de contato/orçamento.
 */
export function trackLeadSubmit(source?: string, templateRef?: string): void {
  if (!isBrowser()) return;

  const resolvedSource = source && source.trim().length > 0 ? source.trim() : "contact_form";
  const resolvedTemplateRef =
    templateRef && templateRef.trim().length > 0 ? templateRef.trim() : "direct";

  if (typeof window.gtag === "function") {
    window.gtag("event", "generate_lead", {
      source: resolvedSource,
      template_ref: resolvedTemplateRef,
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "Lead", {
      content_name:
        templateRef && templateRef.trim().length > 0
          ? templateRef.trim()
          : "orcamento_geral",
    });
  }
}
