/** Fails fast in production when security-critical configuration is missing or weak. */
export function assertProductionEnv() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const problems: string[] = [];
  const secret = process.env.NEXTAUTH_SECRET ?? "";
  if (secret.length < 32) problems.push("NEXTAUTH_SECRET must be set to a random value of at least 32 characters (openssl rand -base64 32)");
  if (!/^https:\/\//.test(process.env.NEXTAUTH_URL ?? "")) problems.push("NEXTAUTH_URL must be an https:// URL");
  if (!process.env.DATABASE_URL) problems.push("DATABASE_URL is not set");
  else if (/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)) problems.push("DATABASE_URL points at localhost; use your hosted database");
  else if (!/sslmode=(require|verify-ca|verify-full)|ssl=true/.test(process.env.DATABASE_URL)) problems.push("DATABASE_URL should enable TLS (add ?sslmode=require)");
  if (process.env.TRUST_PROXY !== "true" && process.env.TRUST_PROXY !== "false") problems.push("TRUST_PROXY must be \"true\" (behind a proxy that sets X-Forwarded-For) or \"false\"");
  if (!process.env.SMTP_HOST) problems.push("SMTP_HOST is not set; password-reset and share emails cannot be delivered");
  if (problems.length) throw new Error(`Invalid production configuration:\n - ${problems.join("\n - ")}`);
}
