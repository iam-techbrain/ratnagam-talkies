import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, lte } from "drizzle-orm";
import { getDb, isDuplicateKey } from "../db";
import { adminAccounts, adminSessions } from "../db/schema";

const username = "admin";
const sessionCookie = "ratnagam_admin";
const sessionLifetime = 8 * 60 * 60;
const lockDuration = 5 * 60 * 1000;
const encoder = new TextEncoder();

type Account = typeof adminAccounts.$inferSelect;

function randomHex(size: number) {
  return randomBytes(size).toString("hex");
}

async function passwordDigest(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt: encoder.encode(salt),
    iterations: 600_000,
  }, key, 256);
  return Buffer.from(digest);
}

async function matchesPassword(password: string, account: Account) {
  if (!password || password.length > 128) return false;
  return timingSafeEqual(await passwordDigest(password, account.salt), Buffer.from(account.digest, "hex"));
}

async function readAccount() {
  const [account] = await getDb().select().from(adminAccounts).where(eq(adminAccounts.username, username)).limit(1);
  return account;
}

async function initialAccount() {
  const existing = await readAccount();
  if (existing) return existing;
  const password = process.env.PORTFOLIO_STARTER_PASSWORD;
  if (!password || password.length < 12 || password.length > 128) return undefined;
  const salt = randomHex(16);
  try {
    await getDb().insert(adminAccounts).values({
      username, salt, digest: (await passwordDigest(password, salt)).toString("hex"),
      version: randomHex(16), mustChange: true, failures: 0, blockedUntil: 0,
    });
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
  }
  return readAccount();
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function readAdminSession() {
  const candidate = (await cookies()).get(sessionCookie)?.value;
  if (!candidate || !/^[a-f0-9]{64}$/.test(candidate)) return null;

  const tokenHash = hashToken(candidate);
  const [session] = await getDb().select({ account: adminAccounts }).from(adminSessions)
    .innerJoin(adminAccounts, eq(adminSessions.accountVersion, adminAccounts.version))
    .where(and(eq(adminSessions.tokenHash, tokenHash), eq(adminAccounts.username, username),
      gt(adminSessions.expiresAt, Date.now())))
    .limit(1);
  return session ? { ...session, tokenHash } : null;
}

export async function getPortfolioAdmin() {
  const session = await readAdminSession();
  return session && !session.account.mustChange ? session.account : null;
}

async function recordFailedAttempt(account: Account) {
  await getDb().transaction(async tx => {
    const where = and(eq(adminAccounts.username, username), eq(adminAccounts.version, account.version));
    const [current] = await tx.select().from(adminAccounts).where(where).for("update");
    const now = Date.now();
    if (!current || current.blockedUntil > now) return;
    const failures = current.blockedUntil ? 1 : current.failures + 1;
    await tx.update(adminAccounts)
      .set({ failures, blockedUntil: failures >= 5 ? now + lockDuration : 0 })
      .where(where);
  });
}

export async function signInAdmin(name: string, password: string) {
  const account = await initialAccount();
  if (!account) return { error: "setup" } as const;
  if (account.blockedUntil > Date.now()) return { error: "locked" } as const;
  if (name !== username || !await matchesPassword(password, account)) {
    await recordFailedAttempt(account);
    return { error: "invalid" } as const;
  }

  return getDb().transaction(async tx => {
    const [result] = await tx.update(adminAccounts).set({ failures: 0, blockedUntil: 0 }).where(and(
      eq(adminAccounts.username, username), eq(adminAccounts.version, account.version),
      lte(adminAccounts.blockedUntil, Date.now()),
    ));
    if (!result.affectedRows) return { error: "signin" } as const;
    await tx.delete(adminSessions).where(lte(adminSessions.expiresAt, Date.now()));
    const token = newSession(account.version);
    await tx.insert(adminSessions).values(token.record);
    return { token: token.value } as const;
  });
}

function newSession(version: string) {
  const value = randomHex(32);
  return {
    value,
    record: { tokenHash: hashToken(value), accountVersion: version, expiresAt: Date.now() + sessionLifetime * 1000 },
  };
}

export async function changeAdminPassword(account: Account, current: string, next: string, confirm: string) {
  if (account.blockedUntil > Date.now()) return { error: "locked" } as const;
  if (!await matchesPassword(current, account)) {
    await recordFailedAttempt(account);
    return { error: "current" } as const;
  }
  if (next.length < 12 || next.length > 128 || next === current || next === process.env.PORTFOLIO_STARTER_PASSWORD) return { error: "length" } as const;
  if (next !== confirm) return { error: "mismatch" } as const;

  const salt = randomHex(16);
  const version = randomHex(16);
  const digest = (await passwordDigest(next, salt)).toString("hex");
  return getDb().transaction(async tx => {
    const [changed] = await tx.update(adminAccounts).set({
      salt, digest, version, failures: 0, blockedUntil: 0, mustChange: false,
    }).where(and(eq(adminAccounts.username, username), eq(adminAccounts.version, account.version),
      lte(adminAccounts.blockedUntil, Date.now())));
    if (!changed.affectedRows) return { error: "signin" } as const;

    await tx.delete(adminSessions).where(eq(adminSessions.accountVersion, account.version));
    const token = newSession(version);
    await tx.insert(adminSessions).values(token.record);
    return { token: token.value } as const;
  });
}

export async function signOutAdmin() {
  const session = await readAdminSession();
  if (session) await getDb().delete(adminSessions).where(eq(adminSessions.tokenHash, session.tokenHash));
}

export function adminRequestOrigin(request: Request) {
  const configured = process.env.SITE_ORIGIN?.trim();
  const origin = configured ? new URL(configured).origin : new URL(request.url).origin;
  return request.headers.get("origin") === origin ? origin : null;
}

export function adminCookie(token: string, origin: string) {
  const secure = origin.startsWith("https://") ? "; Secure" : "";
  return `${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token ? sessionLifetime : 0}${secure}`;
}
