"use client";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

// A client component: `getTranslations` here reads headers() and turns the ISR page into a 500.
export default function LinkPageNotFound() {
  const t = useTranslations("Links.notFound");

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="max-w-md text-muted-foreground">{t("description")}</p>
      <Link href="/" className={buttonVariants({ variant: "default" })}>
        {t("backHome")}
      </Link>
    </div>
  );
}
