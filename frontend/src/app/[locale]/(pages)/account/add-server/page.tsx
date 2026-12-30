"use client";

import AddServerForm from "@/components/form/add-server-form";
import { useTranslations } from "next-intl";

const AddServerPage = () => {
  const t = useTranslations("AddServer");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 py-6 sm:py-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <p className="text-ink-muted">{t("intro")}</p>
      </div>
      <AddServerForm />
    </main>
  );
};

export default AddServerPage;
