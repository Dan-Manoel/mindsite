export interface AutentiqueDocumentInfo {
  id: string;
  name: string;
  signed: boolean;
  signUrl?: string;
  downloadUrl?: string;
}

export interface GetAutentiqueDocumentOptions {
  clientEmail?: string | null;
}

interface AutentiqueSignatureNode {
  public_id?: string | null;
  name?: string | null;
  email?: string | null;
  signed?: { created_at?: string | null } | boolean | null;
  link?: { short_link?: string | null } | null;
}

interface AutentiqueGraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message?: string; extensions?: Record<string, unknown> }>;
}

const AUTENTIQUE_ENDPOINT = "https://api.autentique.com.br/v2/graphql";
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;

async function executeAutentiqueGraphQL<T>(
  token: string,
  operation: string,
  query: string,
  variables: Record<string, unknown>
): Promise<AutentiqueGraphQLResponse<T> | null> {
  const res = await fetch(AUTENTIQUE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  const rawText = await res.text().catch(() => "");
  let parsed: AutentiqueGraphQLResponse<T> | null = null;
  try {
    parsed = rawText ? (JSON.parse(rawText) as AutentiqueGraphQLResponse<T>) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    console.error("[Autentique API Error]", {
      operation,
      status: res.status,
      errors: parsed?.errors || rawText.slice(0, 300),
    });
    return null;
  }

  if (parsed?.errors && parsed.errors.length > 0) {
    console.error("[Autentique API Error]", {
      operation,
      status: res.status,
      errors: parsed.errors.map((e) => e.message || "Erro GraphQL"),
    });
  }

  return parsed;
}

async function createSignatureShortLink(
  token: string,
  publicId: string
): Promise<string | undefined> {
  const trimmedPublicId = publicId.trim();
  if (!trimmedPublicId || !SAFE_ID_REGEX.test(trimmedPublicId)) {
    return undefined;
  }

  const scalarTypes = ["UUID!", "ID!", "String!"] as const;

  for (const scalarType of scalarTypes) {
    const mutation = `
      mutation CreateLinkToSignature($publicId: ${scalarType}) {
        createLinkToSignature(public_id: $publicId) {
          short_link
        }
      }
    `;

    const result = await executeAutentiqueGraphQL<{
      createLinkToSignature?: { short_link?: string | null } | null;
    }>(token, `createLinkToSignature(${scalarType})`, mutation, {
      publicId: trimmedPublicId,
    });

    const generatedLink = result?.data?.createLinkToSignature?.short_link?.trim();
    if (generatedLink) {
      return generatedLink;
    }

    const hasTypeMismatch = Boolean(
      result?.errors?.some((e) => {
        const msg = (e.message || "").toLowerCase();
        return (
          msg.includes("unknown type") ||
          msg.includes("expected type") ||
          msg.includes("variable") ||
          msg.includes("uuid")
        );
      })
    );

    if (!hasTypeMismatch) {
      break;
    }
  }

  return undefined;
}

export async function getAutentiqueDocument(
  docIdOrUrl: string,
  options?: GetAutentiqueDocumentOptions
): Promise<AutentiqueDocumentInfo | null> {
  const trimmed = (docIdOrUrl || "").trim();
  if (!trimmed) return null;

  // Se o valor cadastrado já for um link direto (http:// ou https://), retorna imediatamente
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      id: trimmed,
      name: "Contrato de Prestação de Serviços Digitais",
      signed: false,
      signUrl: trimmed,
      downloadUrl: undefined,
    };
  }

  const token = process.env.AUTENTIQUE_API_TOKEN?.trim();
  if (!token) {
    console.error("[Autentique API Error]", {
      operation: "config",
      message: "AUTENTIQUE_API_TOKEN não configurada no ambiente.",
    });
    return null;
  }

  try {
    const scalarTypes = ["UUID!", "ID!", "String!"] as const;
    let doc: {
      id: string;
      name: string;
      signatures?: AutentiqueSignatureNode[] | null;
      files?: { signed?: string | null; original?: string | null } | null;
    } | null = null;

    for (const scalarType of scalarTypes) {
      const query = `
        query GetDocument($id: ${scalarType}) {
          document(id: $id) {
            id
            name
            signatures {
              public_id
              name
              email
              signed {
                created_at
              }
              link {
                short_link
              }
            }
            files {
              signed
              original
            }
          }
        }
      `;

      const response = await executeAutentiqueGraphQL<{
        document?: {
          id: string;
          name: string;
          signatures?: AutentiqueSignatureNode[] | null;
          files?: { signed?: string | null; original?: string | null } | null;
        } | null;
      }>(token, `GetDocument(${scalarType})`, query, { id: trimmed });

      if (response?.data?.document) {
        doc = response.data.document;
        break;
      }

      const hasTypeMismatch = Boolean(
        response?.errors?.some((e) => {
          const msg = (e.message || "").toLowerCase();
          return (
            msg.includes("unknown type") ||
            msg.includes("expected type") ||
            msg.includes("variable") ||
            msg.includes("uuid")
          );
        })
      );

      if (!hasTypeMismatch) {
        break;
      }
    }

    if (!doc) {
      return null;
    }

    const signatures: AutentiqueSignatureNode[] = Array.isArray(doc.signatures)
      ? doc.signatures
      : [];
    const isSigned = signatures.length > 0 && signatures.every((s) => Boolean(s.signed));
    const pendingSigners = signatures.filter((s) => !s.signed);

    const normalizedClientEmail = (options?.clientEmail || "").trim().toLowerCase();

    // Prioriza signatário pendente cujo e-mail bata com o do cliente;
    // fallback: primeiro signatário pendente que não seja @mindsite.com.br;
    // último fallback: primeiro signatário pendente.
    const clientSignature =
      (normalizedClientEmail
        ? pendingSigners.find(
            (s) => (s.email || "").trim().toLowerCase() === normalizedClientEmail
          )
        : undefined) ||
      pendingSigners.find(
        (s) => !(s.email || "").trim().toLowerCase().endsWith("@mindsite.com.br")
      ) ||
      pendingSigners[0];

    let signUrl = clientSignature?.link?.short_link?.trim() || undefined;

    // Documentos enviados "Via email" retornam link.short_link nulo: gera sob demanda via createLinkToSignature
    if (!isSigned && !signUrl && clientSignature?.public_id) {
      signUrl = await createSignatureShortLink(token, clientSignature.public_id);
    }

    return {
      id: doc.id,
      name: doc.name,
      signed: isSigned,
      signUrl,
      downloadUrl: doc.files?.signed || doc.files?.original || undefined,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[Autentique API Error]", {
      operation: "getAutentiqueDocument",
      message,
    });
    return null;
  }
}
