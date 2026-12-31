"use client";
import { AuthStatus } from "@/components/form/auth-card/auth-status";
import { BlockButton } from "@/components/ui/block-button";
import AuthCard from "@/components/form/auth-card";
import { useAuth } from "@/contexts/auth";
import { confirmProviderLink } from "@/http/auth";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LinkProvider = () => {
  const t = useTranslations("Auth");
  const { token } = useParams();
  const decodedToken = decodeURIComponent(token as string);
  const { setUser, saveToken, setIsLoggedIn } = useAuth();

  const [status, setStatus] = useState<"loading" | "linked" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Le token est à usage unique : le double-invoke des effets en dev (StrictMode)
  // rejouerait la confirmation et afficherait une erreur après un succès.
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const run = async () => {
      try {
        const response = await confirmProviderLink({ token: decodedToken });
        // Le clic sur le lien email prouve la possession du compte : le backend
        // renvoie une session, on connecte directement.
        setUser(response.user);
        saveToken(response.accessToken.token);
        setIsLoggedIn(true);
        setStatus("linked");
      } catch (error: unknown) {
        if (error instanceof Error) {
          setErrorMessage(error.message);
        }
        setStatus("error");
      }
    };

    run();
  }, [decodedToken, setUser, saveToken, setIsLoggedIn]);

  return (
    <AuthCard
      title={t("linkProvider.title")}
      subtitle={t("linkProvider.subtitle")}
    >
      {status === "loading" && <AuthStatus tone="loading" description={t("linkProvider.checking")} />}
      {status === "linked" && (
        <AuthStatus tone="success" title={t("linkProvider.successTitle")} description={t("linkProvider.successDescription")}>
          <BlockButton asChild className="w-full">
              <Link href="/">{t("linkProvider.continue")}</Link>
            </BlockButton>
        </AuthStatus>
      )}
      {status === "error" && (
        <AuthStatus tone="error" title={t("linkProvider.errorTitle")} description={errorMessage ?? t("linkProvider.errorDescription")}>
          <Link href="/login" className="text-sm font-medium underline underline-offset-4">
            {t("linkProvider.backToSignIn")}
          </Link>
        </AuthStatus>
      )}
    </AuthCard>
  );
};

export default LinkProvider;
