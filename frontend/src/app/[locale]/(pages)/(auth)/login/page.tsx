"use client";
import AuthCard from "@/components/form/auth-card";
import LoginForm from "@/components/form/login-form";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { FC } from "react";

const LoginPage: FC = () => {
  const t = useTranslations("Auth");

  return (
    <AuthCard
      title={t("login.title")}
      subtitle={t("login.subtitle")}
    >
      <LoginForm />

      <p className="mt-5 text-center text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link href="/sign-up" className="font-semibold text-ink underline underline-offset-4">
          {t("login.signUp")}
        </Link>
      </p>
    </AuthCard>
  );
};

export default LoginPage;
