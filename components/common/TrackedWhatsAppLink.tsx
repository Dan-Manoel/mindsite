"use client";

import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { trackWhatsAppClick } from "@/lib/analytics";
import { getWhatsAppUrl } from "@/lib/whatsapp";

interface TrackedWhatsAppLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  location: string;
  message?: string;
}

const TrackedWhatsAppLink = forwardRef<
  HTMLAnchorElement,
  TrackedWhatsAppLinkProps
>(function TrackedWhatsAppLink(
  {
    location,
    message,
    href,
    target = "_blank",
    rel = "noopener noreferrer",
    onClick,
    children,
    ...rest
  },
  ref,
) {
  const resolvedHref = href ?? getWhatsAppUrl(message);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    trackWhatsAppClick(location);
    onClick?.(event);
  };

  return (
    <a
      ref={ref}
      href={resolvedHref}
      target={target}
      rel={rel}
      onClick={handleClick}
      {...rest}
    >
      {children}
    </a>
  );
});

export default TrackedWhatsAppLink;
