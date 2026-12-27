"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { passwordSchema } from "@/lib/validations";
import { useT } from "@/components/i18n-provider";

const schema = z.object({ password: passwordSchema });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const t = useT();
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "" } });

  async function onSubmit(values: Values) {
    setFormError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: values.password }),
    });
    if (res.ok) return setDone(true);
    const data = await res.json().catch(() => ({}));
    setFormError(typeof data.error === "string" ? data.error : t("Could not reset password."));
  }

  return (
    <Card className="rounded-none border-0 bg-transparent shadow-none">
      <CardHeader className="text-center [&_h1]:text-3xl [&_h1]:leading-9 [&_h1]:font-extrabold [&_h1]:text-primary">
        <CardTitle as="h1">{t("Reset password")}</CardTitle>
        <CardDescription>{t("Choose a new password for your account.")}</CardDescription>
      </CardHeader>
      {done ? (
        <CardContent role="status" className="space-y-3 text-sm">
          <p>{t("Your password has been updated.")}</p>
          <Button asChild className="w-full"><Link href="/login">{t("Log in")}</Link></Button>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <FormField id="password" label={t("New password")} error={errors.password?.message}>
              <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
            </FormField>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting || !token}>
              {isSubmitting ? t("Saving…") : t("Update password")}
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  );
}
