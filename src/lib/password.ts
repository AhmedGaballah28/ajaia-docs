import crypto from "node:crypto";

const KEYLEN = 64;

/** scrypt hash, stored as `scrypt$<saltHex>$<hashHex>`. No native deps needed. */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, KEYLEN);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}
