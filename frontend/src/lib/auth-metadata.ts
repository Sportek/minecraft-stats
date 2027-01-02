import { ogImage } from "@/lib/og/image";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type AuthPage = "login" | "signUp" | "forgotPassword" | "resetPassword";

export async function authMetadata(params: Promise<{ locale: string }>, page: AuthPage): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: `Auth.${page}` });
  const title = t("title");
  const description = t("metaDescription");

  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: {
      images: [ogImage(locale, "site", "Minecraft Stats")],
      title: `${title} - Minecraft Stats`,
      description,
      type: "website",
    },
  };
}
