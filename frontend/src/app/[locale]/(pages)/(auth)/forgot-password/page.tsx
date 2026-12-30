"use client";
import AuthCard from "@/components/form/auth-card";
import ForgotPasswordForm from "@/components/form/forgot-password-form";
import { useTranslations } from "next-intl";
import { FC } from "react";

const ForgotPasswordPage: FC = () => {
  const t = useTranslations("Auth");

  return (
    <AuthCard
      title={t("forgotPassword.title")}
      subtitle={t("forgotPassword.subtitle")}
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
};

export default ForgotPasswordPage;
