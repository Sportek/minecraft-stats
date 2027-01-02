"use client";

import AddServerForm from "@/components/form/add-server-form";
import { useTranslations } from "next-intl";

const AddServerPage = () => {
  const t = useTranslations("AddServer");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 pt-6 pb-10 sm:py-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <p className="text-ink-muted max-sm:mt-2">{t("intro")}</p>
      </div>
      <AddServerForm />
    </main>
  );
};

export default AddServerPage;
