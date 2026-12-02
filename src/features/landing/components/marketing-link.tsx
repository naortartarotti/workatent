"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useLocale } from "@/i18n/client";
import { localizePath } from "@/i18n/routing";

/**
 * next/link that keeps visitors (and crawlers) in the page's language: marketing hrefs get the
 * language prefix (/faq → /fr/faq), everything else (/sign-up, external) passes through.
 */
export function MarketingLink({ href, ...props }: ComponentProps<typeof Link>) {
  const locale = useLocale();
  return <Link href={typeof href === "string" ? localizePath(href, locale) : href} {...props} />;
}
