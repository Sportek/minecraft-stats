import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

import { PageTitle, SectionTitle } from "@/components/content/headings";
import { TableOfContents } from "@/components/content/table-of-contents";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";

const DOCUMENTS = [
  { href: "/cgu", label: "terms" },
  { href: "/privacy", label: "privacy" },
] as const;

interface LegalPageProps {
  current: (typeof DOCUMENTS)[number]["href"];
  title: string;
  lastUpdated: string;
  sections: { id: string; title: string; content: ReactNode }[];
}

export const LegalPage = async ({ current, title, lastUpdated, sections }: LegalPageProps) => {
  const t = await getTranslations("StaticPages.legal");

  return (
    <main className="w-full flex-1 pt-8 pb-10 sm:pb-8">
      <BlockButtonGroup aria-label={t("documents")} className="mb-6">
        {DOCUMENTS.map(({ href, label }) => (
          <BlockButton key={href} asChild variant="stone" size="sm" aria-current={href === current ? "page" : undefined}>
            <Link href={href}>{t(label)}</Link>
          </BlockButton>
        ))}
      </BlockButtonGroup>

      <div className="grid justify-center gap-14 lg:grid-cols-[16rem_minmax(0,45rem)]">
        <div className="hidden lg:block">
          <TableOfContents label={t("contents")} entries={sections.map(({ id, title }) => ({ id, title }))} />
        </div>

        <article
          className={[
            "min-w-0 max-w-[45rem] wrap-break-word text-[17px] leading-relaxed text-ink-muted",
            "[&_h3]:mt-6 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ink",
            "[&_p]:mb-3.5 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_strong]:text-ink",
            "[&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-[3px]",
          ].join(" ")}
        >
          <PageTitle>{title}</PageTitle>
          <p className="mt-1 text-base">{lastUpdated}</p>
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id}>
              <SectionTitle id={section.id} className="mt-9 mb-2.5 scroll-mt-24 max-sm:mb-2.5">
                {section.title}
              </SectionTitle>
              {section.content}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
};
