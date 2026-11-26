"use client";

import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { trackWhatsAppClick } from "@/lib/analytics";

interface TrackedWhatsAppLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  location: string;
}

const TrackedWhatsAppLink = forwardRef<
  HTMLAnchorElement,
  TrackedWhatsAppLinkProps
>(function TrackedWhatsAppLink(
  {
    location,
    href = "https://w.app/mindsite",
    target = "_blank",
    rel = "noopener noreferrer",
    onClick,
    children,
    ...rest
  },
  ref,
) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    trackWhatsAppClick(location);
    onClick?.(event);
  };

  return (
    <a
      ref={ref}
      href={href}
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
