"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { passwordSchema } from "@/lib/validations";
import { useT } from "@/components/i18n-provider";

const nameSchema = z.object({ name: z.string().trim().min(2, "Name is required").max(80) });
const pwSchema = z.object({ currentPassword: z.string().min(1, "Required"), newPassword: passwordSchema });

function useSubmit() {
  const t = useT();
  const toast = useToast();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(body: unknown, success: string) {
    setMsg(null);
    const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, text: t(success) }); toast(t(success)); return true; }
    const first = typeof data.error === "string" ? data.error : (Object.values(data.error ?? {})[0] as string[] | undefined)?.[0];
    setMsg({ ok: false, text: t(first ?? "Could not save") });
    return false;
  }
  return { msg, submit };
}

export function ProfileForm({ name, email, role }: { name: string; email: string; role: string }) {
  const t = useT();
  const router = useRouter();
  const a = useSubmit();
  const b = useSubmit();
  const f1 = useForm<z.infer<typeof nameSchema>>({ resolver: zodResolver(nameSchema), defaultValues: { name } });
  const f2 = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { currentPassword: "", newPassword: "" } });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-lg">{t("Account")}</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" noValidate onSubmit={f1.handleSubmit(async (v) => { if (await a.submit(v, "Profile updated.")) router.refresh(); })}>
            <p className="text-sm text-muted-foreground">{email} · {role === "CREATOR" ? t("Survey Creator") : t("Respondent")}</p>
            <FormField id="p-name" label={t("Name")} error={f1.formState.errors.name?.message}>
              <Input id="p-name" {...f1.register("name")} />
            </FormField>
            {a.msg && <p role={a.msg.ok ? "status" : "alert"} className={a.msg.ok ? "text-sm" : "text-sm text-destructive"}>{a.msg.text}</p>}
            <Button type="submit" disabled={f1.formState.isSubmitting}>{t("Save")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-lg">{t("Change password")}</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" noValidate onSubmit={f2.handleSubmit(async (v) => { if (await b.submit(v, "Password changed.")) f2.reset(); })}>
            <FormField id="p-cur" label={t("Current password")} error={f2.formState.errors.currentPassword?.message}>
              <Input id="p-cur" type="password" autoComplete="current-password" {...f2.register("currentPassword")} />
            </FormField>
            <FormField id="p-new" label={t("New password")} error={f2.formState.errors.newPassword?.message}>
              <Input id="p-new" type="password" autoComplete="new-password" {...f2.register("newPassword")} />
            </FormField>
            {b.msg && <p role={b.msg.ok ? "status" : "alert"} className={b.msg.ok ? "text-sm" : "text-sm text-destructive"}>{b.msg.text}</p>}
            <Button type="submit" disabled={f2.formState.isSubmitting}>{t("Update password")}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
