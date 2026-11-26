"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { trackTemplateHireClick } from "@/lib/analytics";

interface PreviewHireButtonProps {
  slug: string;
  title: string;
  className?: string;
  style?: CSSProperties;
}

export default function PreviewHireButton({
  slug,
  title,
  className,
  style,
}: PreviewHireButtonProps) {
  return (
    <Link
      className={className}
      href={`/contact?service=template&ref=${encodeURIComponent(slug)}`}
      style={style}
      onClick={() => trackTemplateHireClick(slug, title)}
    >
      Contratar este Template
    </Link>
  );
}
