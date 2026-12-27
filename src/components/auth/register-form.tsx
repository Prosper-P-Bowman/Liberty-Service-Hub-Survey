"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { useT } from "@/components/i18n-provider";

export function RegisterForm() {
  const t = useT();
  const ROLES = [
    { value: "CREATOR", title: t("Survey Creator"), desc: t("Build and distribute surveys") },
    { value: "RESPONDENT", title: t("Respondent"), desc: t("Answer surveys and share your feedback") },
  ] as const;
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", role: "CREATOR" },
  });

  async function onSubmit(values: RegisterInput) {
    setFormError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const fieldErrors = (data.error ?? {}) as Record<string, string[]>;
      let handled = false;
      for (const [field, msgs] of Object.entries(fieldErrors)) {
        if (["name", "email", "password", "role"].includes(field) && msgs?.[0]) {
          setError(field as keyof RegisterInput, { message: msgs[0] });
          handled = true;
        }
      }
      if (!handled) setFormError(t("Something went wrong. Please try again."));
      return;
    }
    const login = await signIn("credentials", { email: values.email, password: values.password, rememberMe: "false", redirect: false });
    if (login?.error) return router.push("/login");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Card className="rounded-none border-0 bg-transparent shadow-none">
      <CardHeader className="text-center [&_h1]:text-3xl [&_h1]:leading-9 [&_h1]:font-extrabold [&_h1]:text-primary">
        <CardTitle as="h1">{t("Create your account")}</CardTitle>
        <CardDescription>{t("Start creating surveys or taking them in minutes.")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>
          )}
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("I want to")}</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("I want to")}>
                  {ROLES.map((r) => (
                    <label
                      key={r.value}
                      className={cn(
                        "cursor-pointer rounded-md border p-3 text-sm focus-within:ring-2 focus-within:ring-ring",
                        field.value === r.value ? "border-primary bg-primary/5" : "border-input"
                      )}
                    >
                      <input type="radio" className="sr-only" name={field.name} value={r.value} checked={field.value === r.value} onChange={() => field.onChange(r.value)} />
                      <span className="block font-medium">{r.title}</span>
                      <span className="block text-muted-foreground">{r.desc}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          />
          <FormField id="name" label={t("Full name")} error={errors.name?.message}>
            <Input id="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} {...register("name")} />
          </FormField>
          <FormField id="email" label={t("Email")} error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
          </FormField>
          <FormField id="password" label={t("Password")} error={errors.password?.message}>
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
          </FormField>
          <p className="text-xs text-muted-foreground">{t("At least 8 characters, including a letter and a number.")}</p>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("Creating account…") : t("Create account")}
          </Button>
          <p className="text-sm text-muted-foreground">
            {t("Already have an account?")} <Link href="/login" className="text-primary underline underline-offset-2">{t("Log in")}</Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
