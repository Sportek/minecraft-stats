"use client";
import { AuthStatus } from "@/components/form/auth-card/auth-status";
import { BlockButton } from "@/components/ui/block-button";
import AuthCard from "@/components/form/auth-card";
import { verifyEmail } from "@/http/auth";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

const VerifyEmail = () => {
  const t = useTranslations("Auth");
  const { token } = useParams();
  const decodedToken = decodeURIComponent(token as string);

  const [status, setStatus] = useState<"loading" | "verified" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        await verifyEmail({ token: decodedToken });
        setStatus("verified");
      } catch (error: unknown) {
        if (error instanceof Error) {
          setErrorMessage(error.message);
        }
        setStatus("error");
      }
    };

    run();
  }, [decodedToken]);

  return (
    <AuthCard
      title={t("verifyEmail.title")}
      subtitle={t("verifyEmail.subtitle")}
    >
      {status === "loading" && <AuthStatus tone="loading" description={t("verifyEmail.checking")} />}
      {status === "verified" && (
        <AuthStatus tone="success" title={t("verifyEmail.successTitle")} description={t("verifyEmail.successDescription")}>
          <BlockButton asChild className="w-full">
              <Link href="/login">{t("verifyEmail.continueToSignIn")}</Link>
            </BlockButton>
        </AuthStatus>
      )}
      {status === "error" && (
        <AuthStatus tone="error" title={t("verifyEmail.errorTitle")} description={errorMessage ?? t("verifyEmail.errorDescription")}>
          <BlockButton asChild className="w-full">
              <Link href="/sign-up">{t("verifyEmail.createNewAccount")}</Link>
            </BlockButton>
          <Link href="/login" className="text-sm font-medium underline underline-offset-4">
            {t("verifyEmail.backToSignIn")}
          </Link>
        </AuthStatus>
      )}
    </AuthCard>
  );
};

export default VerifyEmail;
