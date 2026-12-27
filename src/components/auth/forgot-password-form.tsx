"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { forgotPasswordSchema } from "@/lib/validations";
import { useT } from "@/components/i18n-provider";

type Values = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const t = useT();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  async function onSubmit(values: Values) {
    setFormError(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (res.ok) setSent(true);
    else setFormError(t("Something went wrong. Please try again."));
  }

  return (
    <Card className="rounded-none border-0 bg-transparent shadow-none">
      <CardHeader className="text-center [&_h1]:text-3xl [&_h1]:leading-9 [&_h1]:font-extrabold [&_h1]:text-primary">
        <CardTitle as="h1">{t("Forgot password")}</CardTitle>
        <CardDescription>{t("We'll email you a link to reset it.")}</CardDescription>
      </CardHeader>
      {sent ? (
        <CardContent role="status" className="text-sm">
          {t("If an account exists for that email, a reset link is on its way.")}
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <FormField id="email" label={t("Email")} error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
            </FormField>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t("Sending…") : t("Send reset link")}
            </Button>
          </CardFooter>
        </form>
      )}
      <p className="px-6 pb-6 text-center text-sm">
        <Link href="/login" className="text-primary underline underline-offset-2">{t("Back to log in")}</Link>
      </p>
    </Card>
  );
}
