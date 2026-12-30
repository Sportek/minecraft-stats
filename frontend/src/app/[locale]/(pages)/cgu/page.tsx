import { Metadata } from "next";
import { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildAlternates } from "@/lib/domain-server";
import { LegalPage } from "@/components/content/legal-page";
import { Link } from "@/i18n/navigation";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> => {
  const { locale } = await params;
  const { canonical, languages } = buildAlternates(locale, "/cgu");
  const t = await getTranslations({ locale, namespace: "StaticPages" });

  return {
    title: t("cgu.meta.title"),
    description: t("cgu.meta.description"),
    keywords: t("cgu.meta.keywords"),
    openGraph: {
      title: t("cgu.meta.ogTitle"),
      description: t("cgu.meta.ogDescription"),
      type: "website",
      url: canonical,
    },
    alternates: {
      canonical,
      languages,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
};

const CGU = async ({ params }: { params: Promise<{ locale: string }> }) => {
  setRequestLocale((await params).locale);
  const t = await getTranslations("StaticPages");
  const mail = (chunks: ReactNode) => (
    <a href="mailto:legal@minecraft-stats.com">
      {chunks}
    </a>
  );
  const homeLink = (chunks: ReactNode) => (
    <Link href="/">
      {chunks}
    </Link>
  );
  const privacyLink = (chunks: ReactNode) => (
    <Link href="/privacy">
      {chunks}
    </Link>
  );

  const sections = [
    {
      id: "legalInfo",
      title: t("cgu.legalInfo.title"),
      content: (
        <>
            <p>{t.rich("cgu.legalInfo.body", { mail })}</p>
        </>
      ),
    },
    {
      id: "purpose",
      title: t("cgu.purpose.title"),
      content: (
        <>
            <p>{t.rich("cgu.purpose.body", { link: homeLink })}</p>
        </>
      ),
    },
    {
      id: "registration",
      title: t("cgu.registration.title"),
      content: (
        <>
            <p>{t("cgu.registration.intro")}</p>
            <ul>
              <li>{t("cgu.registration.item1")}</li>
              <li>{t("cgu.registration.item2")}</li>
            </ul>
            <p>{t("cgu.registration.outro")}</p>
        </>
      ),
    },
    {
      id: "dataProcessing",
      title: t("cgu.dataProcessing.title"),
      content: (
        <>
            <h3>{t("cgu.dataProcessing.typesTitle")}</h3>
            <p>{t("cgu.dataProcessing.typesBody")}</p>
            <h3>{t("cgu.dataProcessing.useTitle")}</h3>
            <p>{t("cgu.dataProcessing.useIntro")}</p>
            <ul>
              <li>{t("cgu.dataProcessing.useItem1")}</li>
              <li>{t("cgu.dataProcessing.useItem2")}</li>
              <li>{t("cgu.dataProcessing.useItem3")}</li>
            </ul>
            <h3>{t("cgu.dataProcessing.cookiesTitle")}</h3>
            <p>{t.rich("cgu.dataProcessing.cookiesBody", { link: privacyLink })}</p>
            <h3>{t("cgu.dataProcessing.storageTitle")}</h3>
            <p>{t("cgu.dataProcessing.storageBody")}</p>
            <h3>{t("cgu.dataProcessing.rightsTitle")}</h3>
            <p>{t("cgu.dataProcessing.rightsIntro")}</p>
            <ul>
              <li>{t("cgu.dataProcessing.rightsItem1")}</li>
              <li>{t("cgu.dataProcessing.rightsItem2")}</li>
              <li>{t("cgu.dataProcessing.rightsItem3")}</li>
              <li>{t("cgu.dataProcessing.rightsItem4")}</li>
              <li>{t("cgu.dataProcessing.rightsItem5")}</li>
              <li>{t("cgu.dataProcessing.rightsItem6")}</li>
            </ul>
            <p>{t.rich("cgu.dataProcessing.rightsOutro", { mail })}</p>
            <h3>{t("cgu.dataProcessing.dpoTitle")}</h3>
            <p>{t("cgu.dataProcessing.dpoBody")}</p>
        </>
      ),
    },
    {
      id: "intellectualProperty",
      title: t("cgu.intellectualProperty.title"),
      content: (
        <>
            <p>{t("cgu.intellectualProperty.body")}</p>
        </>
      ),
    },
    {
      id: "obligations",
      title: t("cgu.obligations.title"),
      content: (
        <>
            <p>{t("cgu.obligations.p1")}</p>
            <p>{t.rich("cgu.obligations.p2", { mail })}</p>
        </>
      ),
    },
    {
      id: "liability",
      title: t("cgu.liability.title"),
      content: (
        <>
            <p>{t("cgu.liability.body")}</p>
        </>
      ),
    },
    {
      id: "jurisdiction",
      title: t("cgu.jurisdiction.title"),
      content: (
        <>
            <p>{t("cgu.jurisdiction.body")}</p>
        </>
      ),
    },
    {
      id: "amendments",
      title: t("cgu.amendments.title"),
      content: (
        <>
            <p>{t("cgu.amendments.body")}</p>
        </>
      ),
    },
    {
      id: "contact",
      title: t("cgu.contact.title"),
      content: (
        <>
            <p>{t.rich("cgu.contact.body", { mail })}</p>
        </>
      ),
    },
    {
      id: "voting",
      title: t("cgu.voting.title"),
      content: (
        <>
            <p>{t("cgu.voting.intro")}</p>
            <ul>
              <li>{t("cgu.voting.item1")}</li>
              <li>{t("cgu.voting.item2")}</li>
              <li>{t("cgu.voting.item3")}</li>
            </ul>
            <p>{t.rich("cgu.voting.consent", { link: privacyLink })}</p>
        </>
      ),
    },
    {
      id: "linkPages",
      title: t("cgu.linkPages.title"),
      content: (
        <>
            <p>{t("cgu.linkPages.body")}</p>
        </>
      ),
    },
    {
      id: "privacy",
      title: t("cgu.privacy.title"),
      content: (
        <>
            <p>{t.rich("cgu.privacy.body", { link: privacyLink })}</p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      current="/cgu"
      title={t("cgu.title")}
      lastUpdated={t("cgu.lastUpdated")}
      sections={sections}
    />
  );
};

export default CGU;
