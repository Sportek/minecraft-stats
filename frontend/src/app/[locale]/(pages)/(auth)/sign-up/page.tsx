"use client";
import AuthCard from "@/components/form/auth-card";
import SignUpForm from "@/components/form/sign-up-form";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { FC } from "react";

const SignUpPage: FC = () => {
  const t = useTranslations("Auth");

  return (
    <AuthCard
      title={t("signUp.title")}
      subtitle={t("signUp.subtitle")}
    >
      <SignUpForm />

      <p className="mt-5 text-center text-sm text-muted-foreground">
        {t("signUp.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          {t("signUp.signIn")}
        </Link>
      </p>
    </AuthCard>
  );
};

export default SignUpPage;
