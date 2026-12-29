import crypto from "crypto";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  const normalized = (email ?? "").trim().toLowerCase();
  return Boolean(normalized) && adminEmails().includes(normalized);
}

export function hasValidSetupToken(token?: string | null): boolean {
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (!expected || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

declare global {
  // Set only by the authenticated Super Admin bootstrap endpoint.
  var __busJatraAdminBootstrap: boolean | undefined;
}
