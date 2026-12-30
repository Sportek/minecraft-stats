"use client";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { updateUserLocale } from "@/http/auth";
import { Locale, routing } from "@/i18n/routing";
import { inputClass } from "@/lib/form-classes";
import { useTranslations } from "next-intl";
import { useState } from "react";

const ChangeLocaleForm = () => {
  const t = useTranslations("Account");
  const tCommon = useTranslations("Common");
  const { user, getToken, setUser } = useAuth();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const onChange = async (locale: Locale) => {
    setIsSaving(true);
    try {
      setUser(await updateUserLocale(locale, getToken() ?? ""));
      toast({ title: t("settings.localeSuccessTitle"), variant: "success" });
    } catch (error) {
      toast({
        title: t("settings.localeErrorTitle"),
        description: error instanceof Error ? error.message : undefined,
        variant: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="preferred-locale" className="sr-only">{t("settings.preferredLanguage")}</Label>
      <Select value={user?.locale ?? undefined} onValueChange={onChange} disabled={isSaving}>
        <SelectTrigger id="preferred-locale" className={inputClass}>
          <SelectValue placeholder={t("settings.preferredLanguagePlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {routing.locales.map((locale) => (
            <SelectItem key={locale} value={locale}>
              {tCommon(`languageName.${locale}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {user?.locale === "es" && (
        <p className="text-sm text-muted-foreground">{t("settings.preferredLanguageEmailNote")}</p>
      )}
    </div>
  );
};

export default ChangeLocaleForm;
