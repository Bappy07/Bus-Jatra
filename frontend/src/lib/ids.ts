import crypto from "crypto";

export function makeRef(prefix: string) {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth()+1).padStart(2,"0")}${String(d.getUTCDate()).padStart(2,"0")}`;
  return `${prefix}-${ymd}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
export function makeTicketNumber() { return makeRef("TKT"); }
export function makeBookingReference() { return makeRef("BJ"); }
export function makeVerificationCode() { return crypto.randomBytes(4).toString("hex").toUpperCase(); }
