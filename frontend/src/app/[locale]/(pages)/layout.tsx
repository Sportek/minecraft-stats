import UmamiScript from "@/components/umami-script";
import { areLinkPagesOpen } from "@/http/link-page";
import { GoogleTagManager } from "@next/third-parties/google";
import { setRequestLocale } from "next-intl/server";
import ClientLayout from "../client-layout";

// Menu, footer, consent banner and trackers live here so link pages (`(links)`) get none of them.
export default async function PagesLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Without a container id, GTM would request `gtm.js?id=undefined`, which Google answers with a 400.
  const gtmId = process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER;

  return (
    <>
      {gtmId && <GoogleTagManager gtmId={gtmId} />}
      <link rel="preconnect" href="https://www.clarity.ms" crossOrigin="" />
      <link rel="preconnect" href="https://cloud.umami.is" crossOrigin="" />
      <link rel="dns-prefetch" href="https://scripts.clarity.ms" />
      <UmamiScript />
      <ClientLayout linkPages={await areLinkPagesOpen()}>{children}</ClientLayout>
    </>
  );
}
