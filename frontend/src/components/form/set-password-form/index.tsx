"use client";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

type FormValues = {
  password: string;
  confirmPassword: string;
};

const SetPasswordForm = () => {
  const t = useTranslations("Auth");
  const formSchema = z
    .object({
      password: z.string().min(8).max(72).trim(),
      confirmPassword: z.string().min(8).max(72).trim(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordsDoNotMatch"),
      path: ["confirmPassword"],
    });
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { setPassword } = useAuth();
  const { toast } = useToast();

  const onSubmit = async ({ password }: FormValues) => {
    try {
      await setPassword(password);
      toast({
        title: t("setPassword.successTitle"),
        description: t("setPassword.successDescription"),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("setPassword.errorTitle"),
        description: error instanceof Error ? error.message : t("setPassword.errorTitle"),
        variant: "error",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-4" method="POST">
        <p className="text-sm text-muted-foreground">{t("setPassword.hint")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("setPassword.password")}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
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
                <FormLabel>{t("setPassword.confirmPassword")}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button variant="accent" className="w-full" type="submit" disabled={form.formState.isSubmitting}>
          {t("setPassword.submit")}
        </Button>
      </form>
    </Form>
  );
};

export default SetPasswordForm;
