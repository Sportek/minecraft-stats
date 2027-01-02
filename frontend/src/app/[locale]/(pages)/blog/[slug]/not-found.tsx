"use client";

import { PageTitle } from "@/components/content/headings";
import { BlockButton } from "@/components/ui/block-button";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// Client component on purpose: a not-found boundary receives no params, so a server
// version can't call setRequestLocale and next-intl falls back to headers(), which
// breaks the article page's ISR (DYNAMIC_SERVER_USAGE → 500 on every article).
export default function BlogPostNotFound() {
  const t = useTranslations("Blog");

  return (
    <main className="flex w-full flex-1 flex-col items-center gap-4 py-20 text-center">
      <PageTitle>{t("notFound.title")}</PageTitle>
      <p className="text-ink-muted">{t("notFound.description")}</p>
      <BlockButton asChild>
        <Link href="/blog">{t("allArticles")}</Link>
      </BlockButton>
    </main>
  );
}
