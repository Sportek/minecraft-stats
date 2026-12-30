"use client";

import { DiscordGlyph, GoogleGlyph } from "@/components/form/auth-card/oauth-buttons";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { getLinkedProviders, unlinkProvider } from "@/http/auth";
import { OAuthProvider } from "@/types/auth";
import { useFormatter, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import useSWR from "swr";

const PROVIDERS: { id: OAuthProvider; name: string; glyph: React.ReactNode }[] = [
  { id: "google", name: "Google", glyph: <GoogleGlyph /> },
  { id: "discord", name: "Discord", glyph: <DiscordGlyph /> },
];

/**
 * Section "méthodes de connexion" du compte : liste Google/Discord avec leur état,
 * permet d'en lier (via le flow OAuth, sur le compte connecté) ou d'en délier.
 */
const LinkedProviders = () => {
  const t = useTranslations("Account");
  const format = useFormatter();
  const { user, getToken, loginWithDiscord, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const [unlinking, setUnlinking] = useState<OAuthProvider | null>(null);

  const token = getToken();
  const listRef = useRef<HTMLUListElement>(null);
  const { data: linked, mutate } = useSWR(
    token ? (["account-providers", token] as const) : null,
    ([, accessToken]) => getLinkedProviders(accessToken)
  );

  // Sans mot de passe, il faut conserver au moins un provider lié. Le backend
  // applique la même règle — ceci évite juste un aller-retour voué à l'échec.
  const canUnlink = user?.hasPassword || (linked?.length ?? 0) >= 2;

  const connect: Record<OAuthProvider, () => void> = {
    discord: loginWithDiscord,
    google: loginWithGoogle,
  };

  const handleUnlink = async (provider: OAuthProvider, name: string) => {
    if (!token) return;
    setUnlinking(provider);
    try {
      await unlinkProvider(provider, token);
      await mutate();
      listRef.current?.focus();
      toast({
        title: t("signInMethods.unlinkedTitle"),
        description: t("signInMethods.unlinkedDescription", { provider: name }),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("common.error"),
        description: error instanceof Error ? error.message : t("common.somethingWentWrong"),
        variant: "error",
      });
    } finally {
      setUnlinking(null);
    }
  };

  if (linked === undefined) return <p className="text-sm text-ink-muted">{t("common.loading")}</p>;

  return (
    <ul ref={listRef} tabIndex={-1} className="divide-y divide-line outline-none">
      {PROVIDERS.map(({ id, name, glyph }) => {
        const link = linked.find((candidate) => candidate.provider === id);
        return (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex min-w-0 items-center gap-3">
              {glyph}
              <div className="min-w-0">
                <p className="font-bold">{name}</p>
                <p className="text-sm text-ink-muted">
                  {link
                    ? t("signInMethods.linkedSince", { date: format.dateTime(new Date(link.linkedAt), { dateStyle: "medium" }) })
                    : t("signInMethods.notLinked")}
                </p>
              </div>
            </div>
            {!link && (
              <BlockButton variant="stone" size="sm" onClick={connect[id]}>
                {t("signInMethods.link")}
              </BlockButton>
            )}
            {link && canUnlink && (
              <HoldButton
                size="sm"
                disabled={unlinking === id}
                aria-label={`${t("signInMethods.unlink")} ${name}`}
                confirmMessage={t("signInMethods.unlinkConfirm", { provider: name })}
                onConfirm={() => void handleUnlink(id, name)}
              >
                {t("signInMethods.holdToUnlink")}
              </HoldButton>
            )}
            {link && !canUnlink && <p className="text-sm text-ink-muted">{t("signInMethods.lastMethodHint")}</p>}
          </li>
        );
      })}
    </ul>
  );
};

export default LinkedProviders;
