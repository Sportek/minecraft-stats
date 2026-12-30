"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { EditableAvatar } from "@/components/account/editable-avatar";
import LinkedProviders from "@/components/account/linked-providers";
import { settingsCardClass, SettingsRow } from "@/components/account/settings-row";
import ChangeLocaleForm from "@/components/form/change-locale-form";
import ChangePasswordForm from "@/components/form/change-password-form";
import ChangeUsernameForm from "@/components/form/change-username-form";
import SetPasswordForm from "@/components/form/set-password-form";
import { HoldButton } from "@/components/ui/hold-button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { useTranslations } from "next-intl";
import { useState } from "react";

const SettingsPage = () => {
  const t = useTranslations("Account");
  const { user, logoutAll } = useAuth();
  const { toast } = useToast();
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await logoutAll();
      toast({
        title: t("settings.sessionsRevokedTitle"),
        description: t("settings.sessionsRevokedDescription"),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("common.error"),
        description: error instanceof Error ? error.message : t("common.somethingWentWrong"),
        variant: "error",
      });
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  if (!user) {
    return <div className="text-ink-muted">{t("common.loading")}</div>;
  }

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-extrabold tracking-tight">{t("settings.title")}</h1>

      <div className={settingsCardClass}>
        <SettingsRow title={t("settings.photo")}>
          <EditableAvatar name={user.username} className="size-16 rounded-md" />
        </SettingsRow>
        <SettingsRow title={t("settings.username")}>
          <ChangeUsernameForm />
        </SettingsRow>
        <SettingsRow title={t("settings.email")}>
          <p className="font-semibold break-all">{user.email}</p>
        </SettingsRow>
        <SettingsRow title={t("settings.password")}>
          {user.hasPassword === false ? <SetPasswordForm /> : <ChangePasswordForm />}
        </SettingsRow>
        <SettingsRow title={t("signInMethods.title")}>
          <LinkedProviders />
        </SettingsRow>
        <SettingsRow title={t("settings.preferredLanguage")}>
          <ChangeLocaleForm />
        </SettingsRow>
        <SettingsRow title={t("settings.devices")}>
          <p className="text-sm text-ink-muted">{t("settings.devicesNote")}</p>
          <HoldButton size="sm" disabled={isLoggingOutAll} confirmMessage={t("settings.logoutAllConfirm")} onConfirm={() => void handleLogoutAll()}>
            {t("settings.logoutEverywhere")}
          </HoldButton>
        </SettingsRow>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
