"use client";
import { fetcher, getBaseUrl, HttpError } from "@/app/_cheatcode";
import AuthCard from "@/components/form/auth-card";
import Loader from "@/components/loader";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { AccessToken, User } from "@/types/auth";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import useSWR from "swr";
import { takeReturnPath } from "@/lib/return-to";

type CallbackResponse =
  | { user: User; accessToken: AccessToken }
  // La requête portait déjà une session : le provider a été lié à ce compte.
  | { status: "linked" }
  // Un compte existe avec cet email mais ce provider n'y est pas encore lié :
  // le backend a envoyé un email de confirmation au lieu de connecter.
  | { status: "link_email_sent"; message: string };

const CallbackPage = () => {
  const t = useTranslations("Auth");
  const provider = useParams().provider;
  const callbackQuery = useSearchParams().toString();
  const providerName = provider === "google" ? "Google" : "Discord";

  const { setUser, saveToken, setIsLoggedIn, getToken } = useAuth();
  const { data, error, isLoading } = useSWR<CallbackResponse>(
    `${getBaseUrl()}/callback/${provider}?${callbackQuery}`,
    (url: string) => {
      const token = getToken();
      return fetcher(url, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    },
    // Le code OAuth est à usage unique : ne jamais rejouer la requête.
    { shouldRetryOnError: false, revalidateOnFocus: false, revalidateOnReconnect: false },
  );

  const router = useRouter();
  const { toast } = useToast();

  const isLinkEmailSent = data !== undefined && "status" in data && data.status === "link_email_sent";

  useEffect(() => {
    if (isLoading || isLinkEmailSent) return;
    if (data && "user" in data && data.user.username) {
      setUser(data.user);
      saveToken(data.accessToken.token);
      setIsLoggedIn(true);
      router.push(takeReturnPath());
      return;
    }
    if (data && "status" in data) {
      router.push("/account/settings");
      toast({
        title: t("callback.linkedTitle"),
        description: t("callback.linkedDescription", { provider: providerName }),
        variant: "success",
      });
      return;
    }

    const isSignedIn = getToken() !== null;
    router.push(isSignedIn ? "/account/settings" : "/login");
    if (!isSignedIn) setIsLoggedIn(false);
    toast({
      title: t("callback.errorTitle", { provider: providerName }),
      description: error instanceof HttpError ? error.message : t("callback.errorDescription"),
      variant: "error",
    });
  }, [data, error, router, setUser, saveToken, setIsLoggedIn, getToken, toast, providerName, isLoading, isLinkEmailSent, t]);

  if (isLinkEmailSent) {
    return (
      <AuthCard
        icon={<Icon icon="lucide:mail-check" className="h-4.5 w-4.5" />}
        title={t("callback.linkEmailSentTitle")}
        subtitle={t("callback.linkEmailSentSubtitle", { provider: providerName })}
      >
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <Icon icon="lucide:mail" className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">
              {t("callback.linkEmailSentDescription", { provider: providerName })}
            </p>
            <p className="text-sm text-muted-foreground">{t("callback.linkEmailSentExpiry")}</p>
          </div>
          <Link
            href="/login"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("callback.backToSignIn")}
          </Link>
        </div>
      </AuthCard>
    );
  }

  return <div>{isLoading && <Loader message={t("callback.connecting", { provider: String(provider) })} />}</div>;
};

export default CallbackPage;
