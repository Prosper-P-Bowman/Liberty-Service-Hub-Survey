import { createHash } from "crypto";

export function pseudonymousId(value: string): string {
  return createHash("sha256").update(value.toLowerCase()).digest("hex").slice(0, 16);
}

export function securityEvent(event: string, details: Record<string, unknown> = {}): void {
  console.warn(JSON.stringify({
    type: "security_event",
    event,
    timestamp: new Date().toISOString(),
    ...details,
  }));
}
