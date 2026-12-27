import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb, type DB } from "./db";
import { getUserById, type PublicUser } from "./documents";
import { UnauthorizedError } from "./errors";

export const SESSION_COOKIE = "ajaia_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function secret(): string {
  return process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** Signed, stateless session token: `<userId>.<expiresAt>.<hmac>`. */
export function createSessionToken(userId: number, ttlSeconds = SESSION_TTL_SECONDS): string {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [idPart, expPart, signature] = parts;
  const expected = sign(`${idPart}.${expPart}`);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const expires = Number(expPart);
  if (!Number.isFinite(expires) || expires * 1000 < Date.now()) return null;
  const userId = Number(idPart);
  return Number.isInteger(userId) ? userId : null;
}

/** The signed-in user for the current request, or null. */
export async function getCurrentUser(db: DB = getDb()): Promise<PublicUser | null> {
  const store = await cookies();
  const userId = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (userId === null) return null;
  return getUserById(db, userId);
}

export async function requireUser(db: DB = getDb()): Promise<PublicUser> {
  const user = await getCurrentUser(db);
  if (!user) throw new UnauthorizedError();
  return user;
}

export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;
