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
  const { canonical, languages } = buildAlternates(locale, "/privacy");
  const t = await getTranslations({ locale, namespace: "StaticPages" });

  return {
    title: t("privacy.meta.title"),
    description: t("privacy.meta.description"),
    keywords: t("privacy.meta.keywords"),
    openGraph: {
      title: t("privacy.meta.ogTitle"),
      description: t("privacy.meta.ogDescription"),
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

const Privacy = async ({ params }: { params: Promise<{ locale: string }> }) => {
  setRequestLocale((await params).locale);
  const t = await getTranslations("StaticPages");
  const mail = (chunks: ReactNode) => (
    <a href="mailto:legal@minecraft-stats.com">
      {chunks}
    </a>
  );
  const extLink = (href: string) => {
    const ExtLink = (chunks: ReactNode) => (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {chunks}
      </a>
    );
    return ExtLink;
  };
  const termsLink = (chunks: ReactNode) => (
    <Link href="/cgu">
      {chunks}
    </Link>
  );
  const contactLink = (chunks: ReactNode) => (
    <Link href="/contact">
      {chunks}
    </Link>
  );

  const sections = [
    {
      id: "overview",
      title: t("privacy.overview.title"),
      content: (
        <>
            <p>{t.rich("privacy.overview.body", { link: termsLink })}</p>
        </>
      ),
    },
    {
      id: "dataCollect",
      title: t("privacy.dataCollect.title"),
      content: (
        <>
            <h3>{t("privacy.dataCollect.accountTitle")}</h3>
            <p>{t("privacy.dataCollect.accountBody")}</p>
            <h3>{t("privacy.dataCollect.contentTitle")}</h3>
            <p>{t("privacy.dataCollect.contentBody")}</p>
            <h3>{t("privacy.dataCollect.usageTitle")}</h3>
            <p>{t("privacy.dataCollect.usageBody")}</p>
        </>
      ),
    },
    {
      id: "howWeUse",
      title: t("privacy.howWeUse.title"),
      content: (
        <>
            <ul>
              <li>{t("privacy.howWeUse.item1")}</li>
              <li>{t("privacy.howWeUse.item2")}</li>
              <li>{t("privacy.howWeUse.item3")}</li>
              <li>{t("privacy.howWeUse.item4")}</li>
              <li>{t("privacy.howWeUse.item5")}</li>
            </ul>
        </>
      ),
    },
    {
      id: "cookies",
      title: t("privacy.cookies.title"),
      content: (
        <>
            <p>{t("privacy.cookies.body")}</p>
        </>
      ),
    },
    {
      id: "firstParty",
      title: t("privacy.firstParty.title"),
      content: (
        <>
            <p>{t("privacy.firstParty.intro")}</p>

            <h3>{t("privacy.firstParty.anonymousTitle")}</h3>
            <p>{t("privacy.firstParty.anonymousBody")}</p>

            <h3>{t("privacy.firstParty.detailedTitle")}</h3>
            <p>{t("privacy.firstParty.detailedBody")}</p>

            <h3>{t("privacy.firstParty.whatTitle")}</h3>
            <ul>
              <li>{t("privacy.firstParty.whatItem1")}</li>
              <li>{t("privacy.firstParty.whatItem2")}</li>
              <li>{t("privacy.firstParty.whatItem3")}</li>
              <li>{t("privacy.firstParty.whatItem4")}</li>
            </ul>

            <h3>{t("privacy.firstParty.consentTitle")}</h3>
            <p>{t("privacy.firstParty.consentBody")}</p>

            <h3>{t("privacy.firstParty.linkTitle")}</h3>
            <p>{t("privacy.firstParty.linkBody")}</p>

            <h3>{t("privacy.firstParty.retentionTitle")}</h3>
            <p>{t("privacy.firstParty.retentionBody")}</p>
        </>
      ),
    },
    {
      id: "linkPages",
      title: t("privacy.linkPages.title"),
      content: (
        <>
            <p>{t("privacy.linkPages.intro")}</p>

            <h3>{t("privacy.linkPages.countedTitle")}</h3>
            <p>{t("privacy.linkPages.countedBody")}</p>

            <h3>{t("privacy.linkPages.identityTitle")}</h3>
            <p>{t("privacy.linkPages.identityBody")}</p>

            <h3>{t("privacy.linkPages.safetyTitle")}</h3>
            <p>{t("privacy.linkPages.safetyBody")}</p>

            <h3>{t("privacy.linkPages.sharingTitle")}</h3>
            <p>{t("privacy.linkPages.sharingBody")}</p>
        </>
      ),
    },
    {
      id: "thirdParty",
      title: t("privacy.thirdParty.title"),
      content: (
        <>

            <h3>{t("privacy.thirdParty.umamiTitle")}</h3>
            <p>{t("privacy.thirdParty.umamiBody")}</p>
            <p>{t.rich("privacy.thirdParty.umamiMore", { link: extLink("https://umami.is/privacy") })}</p>

            <h3>{t("privacy.thirdParty.gtmTitle")}</h3>
            <p>{t("privacy.thirdParty.gtmBody")}</p>
            <p>
              {t.rich("privacy.thirdParty.gtmMore", { link: extLink("https://policies.google.com/privacy") })}
            </p>

            <h3>{t("privacy.thirdParty.clarityTitle")}</h3>
            <p>{t("privacy.thirdParty.clarityBody")}</p>
            <p>
              {t.rich("privacy.thirdParty.clarityMore", {
                link: extLink("https://privacy.microsoft.com/privacystatement"),
              })}
            </p>

            <h3>{t("privacy.thirdParty.adsenseTitle")}</h3>
            <p>{t("privacy.thirdParty.adsenseBody")}</p>
            <p>
              {t.rich("privacy.thirdParty.adsenseMore", {
                link1: extLink("https://adssettings.google.com/"),
                link2: extLink("https://policies.google.com/technologies/ads"),
              })}
            </p>

            <h3>{t("privacy.thirdParty.authTitle")}</h3>
            <p>{t("privacy.thirdParty.authBody")}</p>
        </>
      ),
    },
    {
      id: "storage",
      title: t("privacy.storage.title"),
      content: (
        <>
            <p>{t("privacy.storage.body")}</p>
        </>
      ),
    },
    {
      id: "retention",
      title: t("privacy.retention.title"),
      content: (
        <>
            <p>{t("privacy.retention.body")}</p>
        </>
      ),
    },
    {
      id: "rights",
      title: t("privacy.rights.title"),
      content: (
        <>
            <p>{t("privacy.rights.intro")}</p>
            <ul>
              <li>{t("privacy.rights.item1")}</li>
              <li>{t("privacy.rights.item2")}</li>
              <li>{t("privacy.rights.item3")}</li>
              <li>{t("privacy.rights.item4")}</li>
              <li>{t("privacy.rights.item5")}</li>
              <li>{t("privacy.rights.item6")}</li>
            </ul>
            <p>{t.rich("privacy.rights.outro", { mail })}</p>
        </>
      ),
    },
    {
      id: "contact",
      title: t("privacy.contact.title"),
      content: (
        <>
            <p>{t.rich("privacy.contact.body", { mail, link: contactLink })}</p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      current="/privacy"
      title={t("privacy.title")}
      lastUpdated={t("privacy.lastUpdated")}
      sections={sections}
    />
  );
};

export default Privacy;
