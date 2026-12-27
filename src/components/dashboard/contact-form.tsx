"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/components/i18n-provider";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email"),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(3000),
});

export function ContactForm({ name, email }: { name: string; email: string }) {
  const t = useT();
  const toast = useToast();
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name, email, message: "" },
  });

  async function onSubmit(v: z.infer<typeof schema>) {
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
    setState(res.ok ? "sent" : "error");
    if (res.ok) toast(t("Message sent"));
  }

  if (state === "sent") return <p role="status">{t("Thanks! We'll get back to you soon.")}</p>;
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <FormField id="c-name" label={t("Name")} error={errors.name?.message}><Input id="c-name" {...register("name")} /></FormField>
      <FormField id="c-email" label={t("Email")} error={errors.email?.message}><Input id="c-email" type="email" {...register("email")} /></FormField>
      <FormField id="c-msg" label={t("Message")} error={errors.message?.message}>
        <textarea id="c-msg" rows={5} className="w-full rounded-md border border-input bg-card p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" {...register("message")} />
      </FormField>
      {state === "error" && <p role="alert" className="text-sm text-destructive">{t("Could not send your message. Try again later.")}</p>}
      <Button type="submit" disabled={isSubmitting}>{isSubmitting ? t("Sending…") : t("Send message")}</Button>
    </form>
  );
}
