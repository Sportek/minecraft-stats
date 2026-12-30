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
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { FC, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

type SignUpFormProps = React.HTMLAttributes<HTMLFormElement>;

const formSchema = z.object({
  username: z.string().min(3).max(254).trim(),
  email: z.string().email().max(254).trim(),
  password: z.string().min(8).max(72).trim(),
});

const SignUpForm: FC<SignUpFormProps> = ({ className, ...props }) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      email: "",
    },
  });

  const t = useTranslations("Auth");
  const { register, loginWithDiscord, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Bumping this key remounts the widget for a fresh token after a failure.
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaMissing = isTurnstileEnabled && !captchaToken;

  const onSubmit = async (credentials: z.infer<typeof formSchema>) => {
    try {
      setLoading(true);
      await register(credentials.username, credentials.email, credentials.password, captchaToken);
      toast({
        title: t("signUpForm.successTitle"),
        description: t("signUpForm.successDescription"),
        variant: "success",
      });
    } catch (error) {
      if (error instanceof Error) {
        toast({
          title: t("signUpForm.errorTitle"),
          description: error.message,
          variant: "error",
        });
        form.reset();
        setCaptchaToken(null);
        setCaptchaKey((key) => key + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("space-y-5", className)}>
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
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fields.username")}</FormLabel>
                <FormControl>
                  <Input className={inputClass} autoComplete="username" placeholder={t("fields.usernamePlaceholder")} {...field} />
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
                  <Input className={inputClass}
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

          <Turnstile key={captchaKey} onToken={setCaptchaToken} className="flex justify-center" />

          <BlockButton
            className="w-full"
            type="submit"
            disabled={loading || captchaMissing}
          >
            {loading ? (
              <>
                <Spinner size="xs" tone="current" className="mr-2" />
                {t("signUpForm.submitting")}
              </>
            ) : (
              t("signUpForm.submit")
            )}
          </BlockButton>

          <p className="text-center text-xs text-muted-foreground">
            {t.rich("signUpForm.terms", {
              link: (chunks) => (
                <a href="/cgu" className="underline hover:text-foreground">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </form>
      </Form>
    </div>
  );
};

export default SignUpForm;
