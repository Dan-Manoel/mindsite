export const MINDSITE_WHATSAPP_NUMBER = "5511947675814";
export const MINDSITE_WHATSAPP_DISPLAY = "+55 11 94767-5814";
export const MINDSITE_TEL_HREF = "tel:+5511947675814";
export const MINDSITE_WHATSAPP_DEFAULT_MESSAGE =
  "Olá, vim do site e gostaria de falar sobre meu projeto.";

export function getWhatsAppUrl(
  message: string = MINDSITE_WHATSAPP_DEFAULT_MESSAGE,
): string {
  const cleanDigits = MINDSITE_WHATSAPP_NUMBER.replace(/\D/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}
