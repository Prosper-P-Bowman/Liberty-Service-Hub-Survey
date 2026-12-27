import nodemailer, { type Transporter } from "nodemailer";

type Mail = { to: string | string[]; subject: string; text: string };

let transport: Transporter | null = null;

function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transport;
}

/** Sends via SMTP. Without SMTP_HOST, logs the message in development and throws in production. */
export async function sendMail({ to, subject, text }: Mail) {
  const t = getTransport();
  if (!t) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    console.log(`[mail:dev] To: ${Array.isArray(to) ? to.join(", ") : to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await t.sendMail({ from: process.env.MAIL_FROM ?? "Liberty Service Hub <no-reply@localhost>", to, subject, text });
}
