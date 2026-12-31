"use client";
import { AuthStatus } from "@/components/form/auth-card/auth-status";
import { BlockButton } from "@/components/ui/block-button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { inputClass } from "@/lib/form-classes";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { Turnstile, isTurnstileEnabled } from "@/components/form/turnstile";
import { requestPasswordReset } from "@/http/auth";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { FC, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

type ForgotPasswordFormProps = React.HTMLAttributes<HTMLFormElement>;

const formSchema = z.object({
  email: z.string().email().max(254).trim(),
});

const ForgotPasswordForm: FC<ForgotPasswordFormProps> = ({ className, ...props }) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: "" },
  });

  const t = useTranslations("Auth");
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Bumping this key remounts the widget for a fresh token after a failure.
  const [captchaKey, setCaptchaKey] = useState(0);

  const isSubmitting = form.formState.isSubmitting;
  const captchaMissing = isTurnstileEnabled && !captchaToken;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      await requestPasswordReset({ email: values.email, turnstileToken: captchaToken });
      // Backend replies with the same generic response whether or not the account
      // exists (anti-enumeration), so we always land on the confirmation screen.
      setSubmitted(true);
    } catch (error) {
      setCaptchaToken(null);
      setCaptchaKey((key) => key + 1);
      toast({
        title: t("forgotPassword.errorTitle"),
        description: error instanceof Error ? error.message : t("forgotPassword.errorTitle"),
        variant: "error",
      });
    }
  };

  if (submitted) {
    return (
      <AuthStatus tone="success" title={t("forgotPassword.emailSentTitle")} description={t("forgotPassword.emailSentDescription")}>
        <BlockButton asChild className="w-full">
          <Link href="/login">{t("forgotPassword.backToSignIn")}</Link>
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.email")}</FormLabel>
                <FormControl>
                  <Input className={inputClass} type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Turnstile key={captchaKey} onToken={setCaptchaToken} className="flex justify-center" />

          <BlockButton className="w-full"
            type="submit"
            disabled={isSubmitting || captchaMissing}
          >
            {isSubmitting ? (
              <>
                <Spinner size="xs" tone="current" className="" />
                {t("forgotPassword.submitting")}
              </>
            ) : (
              t("forgotPassword.submit")
            )}
          </BlockButton>
        </form>
      </Form>

      <p className="text-center text-sm text-ink-muted">
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          {t("forgotPassword.backToSignIn")}
        </Link>
      </p>
    </div>
  );
};

export default ForgotPasswordForm;
