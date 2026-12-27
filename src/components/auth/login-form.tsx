"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validations";
import { useT } from "@/components/i18n-provider";

type Values = z.input<typeof loginSchema>;

// Only allow same-origin relative redirects
function safeCallback(url: string | null) {
  if (!url || !url.startsWith("/") || url.includes("\\")) return "/dashboard";
  try {
    const u = new URL(url, window.location.origin);
    return u.origin === window.location.origin ? u.pathname + u.search + u.hash : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

export function LoginForm() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", rememberMe: false } });

  async function onSubmit(values: Values) {
    setFormError(null);
    const res = await signIn("credentials", {
      email: values.email,
      password: values.password,
      rememberMe: String(!!values.rememberMe),
      redirect: false,
    });
    if (!res || res.error) {
      setFormError(t("Invalid email or password."));
      return;
    }
    router.push(safeCallback(params.get("callbackUrl")));
    router.refresh();
  }

  return (
    <Card className="rounded-none border-0 bg-transparent shadow-none">
      <CardHeader className="text-center [&_h1]:text-3xl [&_h1]:leading-9 [&_h1]:font-extrabold [&_h1]:text-primary">
        <CardTitle as="h1">{t("Welcome to Liberty Service Hub")}</CardTitle>
        <CardDescription>{t("Log in to manage your surveys.")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {formError}
            </p>
          )}
          <FormField id="email" label={t("Email")} error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
          </FormField>
          <FormField
            id="password"
            label={t("Password")}
            error={errors.password?.message}
            action={
              <Link href="/forgot-password" className="inline-block py-1 text-sm text-primary underline underline-offset-2">
                {t("Forgot password?")}
              </Link>
            }
          >
            <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
          </FormField>
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="rememberMe"
              render={({ field }) => (
                <Checkbox id="rememberMe" checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} />
              )}
            />
            <Label htmlFor="rememberMe" className="font-normal">{t("Remember me")}</Label>
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("Logging in…") : t("Log in")}
          </Button>
          <p className="text-sm text-muted-foreground">
            {t("New here?")}{" "}
            <Link href="/register" className="text-primary underline underline-offset-2">{t("Create an account")}</Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
