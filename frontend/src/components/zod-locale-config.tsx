"use client";

import { useLocale } from "next-intl";
import { z } from "zod";

// Localizes Zod's default validation messages. Rendered by <Form>, so only pages with a form load Zod.
// Set synchronously on render so the locale is in effect before any schema parses.
const ZOD_LOCALES = {
  fr: z.locales.fr,
  es: z.locales.es,
  en: z.locales.en,
} as const;

export function ZodLocaleConfig() {
  const locale = useLocale();
  const zodLocale = ZOD_LOCALES[locale as keyof typeof ZOD_LOCALES] ?? z.locales.en;
  z.config(zodLocale());
  return null;
}
