"use client";
import { useAuth } from "@/contexts/auth";
import { usePathname, useRouter } from "@/i18n/navigation";
import { rememberReturnPath } from "@/lib/return-to";
import Loader from "@/components/loader";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

const AccountLayout = ({ children }: { children: React.ReactNode }) => {
  const { isLoggedIn, isAuthLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("Common");

  // Wait for the /me read to settle before deciding: redirecting while the
  // session is still loading would kick out a logged-in user on a hard refresh.
  useEffect(() => {
    if (isAuthLoading || isLoggedIn) return;
    rememberReturnPath(pathname + window.location.search);
    router.push("/login");
  }, [isAuthLoading, isLoggedIn, pathname, router]);

  if (isAuthLoading) return <Loader message={t("loading")} className="min-h-[60vh]" />;

  return <>{children}</>;
};

export default AccountLayout;
