"use client";
import AuthCard from "@/components/form/auth-card";
import ResetPasswordForm from "@/components/form/reset-password-form";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { FC } from "react";

const ResetPasswordPage: FC = () => {
  const t = useTranslations("Auth");
  const { token } = useParams();
  const decodedToken = decodeURIComponent(token as string);

  return (
    <AuthCard
      title={t("resetPassword.title")}
      subtitle={t("resetPassword.subtitle")}
    >
      <ResetPasswordForm token={decodedToken} />
    </AuthCard>
  );
};

export default ResetPasswordPage;
