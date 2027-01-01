import { ComparePicker } from "@/components/compare/compare-picker";
import { getTranslations } from "next-intl/server";
import { bandClass } from "./section";

export async function CompareBand() {
  const t = await getTranslations("Home.compare");

  return (
    <section className={bandClass}>
      <h2 className="mb-5 sm:mb-3 text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <ComparePicker />
    </section>
  );
}
