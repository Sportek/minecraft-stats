"use client";
import { AuthStatus } from "@/components/form/auth-card/auth-status";
import { BlockButton } from "@/components/ui/block-button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { inputClass } from "@/lib/form-classes";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { resetPassword } from "@/http/auth";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { FC, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

interface ResetPasswordFormProps extends React.HTMLAttributes<HTMLFormElement> {
  token: string;
}

type FormValues = {
  password: string;
  confirmPassword: string;
};

const ResetPasswordForm: FC<ResetPasswordFormProps> = ({ token, className, ...props }) => {
  const t = useTranslations("Auth");
  const formSchema = useMemo(
    () =>
      z
        .object({
          password: z.string().min(8).max(72).trim(),
          confirmPassword: z.string().min(8).max(72).trim(),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: t("validation.passwordsDoNotMatch"),
          path: ["confirmPassword"],
        }),
    [t],
  );
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const { toast } = useToast();
  const [done, setDone] = useState(false);

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (values: FormValues) => {
    try {
      await resetPassword({ token, password: values.password });
      setDone(true);
    } catch (error) {
      toast({
        title: t("resetPassword.errorTitle"),
        description: error instanceof Error ? error.message : t("resetPassword.errorTitle"),
        variant: "error",
      });
    }
  };

  if (done) {
    return (
      <AuthStatus tone="success" title={t("resetPassword.successTitle")} description={t("resetPassword.successDescription")}>
        <BlockButton asChild className="w-full">
          <Link href="/login">{t("resetPassword.continueToSignIn")}</Link>
        </BlockButton>
      </AuthStatus>
    );
  }

  return (
    <div className={cn("space-y-5", className)}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" {...props} method="POST">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("resetPassword.newPassword")}</FormLabel>
                <FormControl>
                  <Input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    placeholder={t("fields.passwordHint")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("resetPassword.confirmPassword")}</FormLabel>
                <FormControl>
                  <Input className={inputClass} type="password" autoComplete="new-password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <BlockButton className="w-full"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Spinner size="xs" tone="current" className="" />
                {t("resetPassword.submitting")}
              </>
            ) : (
              t("resetPassword.submit")
            )}
          </BlockButton>
        </form>
      </Form>

      <p className="text-center text-sm text-ink-muted">
        <Link href="/forgot-password" className="font-semibold text-ink underline underline-offset-4">
          {t("resetPassword.requestNewLink")}
        </Link>
      </p>
    </div>
  );
};

export default ResetPasswordForm;
