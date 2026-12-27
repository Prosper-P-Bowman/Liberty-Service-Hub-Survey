"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/components/i18n-provider";

export function SharePanel({ surveyId, link, qr, active }: { surveyId: string; link: string; qr: string; active: boolean }) {
  const t = useT();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [emails, setEmails] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast(t("Link copied to clipboard"));
    setTimeout(() => setCopied(false), 2000);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setMsg(null);
    const list = emails.split(/[\s,;]+/).filter(Boolean);
    const res = await fetch(`/api/surveys/${surveyId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emails: list }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (res.ok) {
      toast(t("Invitation sent to {n} recipient(s).", { n: data.sent }));
      setEmails("");
    } else {
      const text = res.status === 429 ? t("Too many attempts. Please wait a moment and try again.") : t("Could not send emails");
      setMsg({ ok: false, text });
      toast(text, "error");
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        {!active && <p className="text-sm text-muted-foreground">{t("The link only works while the survey is Active.")}</p>}
        <div className="space-y-2">
          <Label htmlFor="share-link">{t("Shareable link")}</Label>
          <div className="flex gap-2">
            <Input id="share-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
            <Button type="button" variant="outline" onClick={copy}>
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? t("Copied") : t("Copy")}
            </Button>
          </div>
        </div>
        <form onSubmit={send} className="space-y-2">
          <Label htmlFor="share-emails">{t("Share via email (up to 10, separated by commas)")}</Label>
          <div className="flex gap-2">
            <Input id="share-emails" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="a@example.com, b@example.com" disabled={!active} />
            <Button type="submit" disabled={!active || sending || !emails.trim()}>{sending ? t("Sending…") : t("Send")}</Button>
          </div>
          {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm" : "text-sm text-destructive"}>{msg.text}</p>}
        </form>
      </div>
      <div className="flex flex-col items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={t("QR code for the survey link")} width={160} height={160} className="rounded-md border bg-white p-2" />
        <a href={qr} download="survey-qr.png" className="text-sm text-primary hover:underline">{t("Download QR")}</a>
      </div>
    </div>
  );
}
