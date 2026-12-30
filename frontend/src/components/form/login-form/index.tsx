"use client";
import EmailDivider from "@/components/form/auth-card/email-divider";
import OAuthButtons from "@/components/form/auth-card/oauth-buttons";
import { BlockButton } from "@/components/ui/block-button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { inputClass } from "@/lib/form-classes";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { Turnstile, isTurnstileEnabled } from "@/components/form/turnstile";
import { useAuth } from "@/contexts/auth";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { FC, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

type LoginFormProps = React.HTMLAttributes<HTMLFormElement>;

const formSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(8).trim(),
});

const LoginForm: FC<LoginFormProps> = ({ className, ...props }) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const t = useTranslations("Auth");
  const { login, loginWithDiscord, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Bumping this key remounts the widget to get a fresh token after a failure
  // (Turnstile tokens are single-use).
  const [captchaKey, setCaptchaKey] = useState(0);

  const isSubmitting = form.formState.isSubmitting;
  const captchaMissing = isTurnstileEnabled && !captchaToken;

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaKey((key) => key + 1);
  };

  const onSubmit = async (credentials: z.infer<typeof formSchema>) => {
    const response = await login(credentials.email, credentials.password, captchaToken);
    if (response?.message) {
      resetCaptcha();
      toast({
        title: t("loginForm.errorTitle"),
        description: response.message,
        variant: "error",
      });
    } else {
      toast({
        title: t("loginForm.successTitle"),
        description: t("loginForm.successDescription"),
        variant: "success",
      });
    }
  };

  return (
    <div className={cn("space-y-5", className)}>
      {/* OAuth first (modern pattern). */}
      <OAuthButtons onDiscord={loginWithDiscord} onGoogle={loginWithGoogle} />

      <EmailDivider />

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
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.password")}</FormLabel>
                <FormControl>
                  <Input className={inputClass} type="password" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm font-medium underline underline-offset-4">
              {t("login.forgotPassword")}
            </Link>
          </div>

          <Turnstile key={captchaKey} onToken={setCaptchaToken} className="flex justify-center" />

          <BlockButton
            className="w-full"
            type="submit"
            disabled={isSubmitting || captchaMissing}
          >
            {isSubmitting ? (
              <>
                <Spinner size="xs" tone="current" className="mr-2" />
                {t("loginForm.submitting")}
              </>
            ) : (
              t("loginForm.submit")
            )}
          </BlockButton>
        </form>
      </Form>
    </div>
  );
};

export default LoginForm;
