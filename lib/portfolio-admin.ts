import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const username = "admin";
const sessionCookie = "ratnagam_admin";
const sessionLifetime = 8 * 60 * 60;
const lockDuration = 5 * 60 * 1000;

const failedAttempts = new Map<string, { failures: number; blockedUntil: number }>();

function configuredPassword() {
  const password = process.env.ADMIN_PASSWORD?.trim() || process.env.PORTFOLIO_STARTER_PASSWORD?.trim() || "";
  return password.length >= 8 && password.length <= 128 ? password : "";
}

function signingSecret() {
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit) return explicit;
  const password = configuredPassword();
  if (!password) return "";
  const scope = process.env.BLOB_READ_WRITE_TOKEN?.trim() || "local-ratnagam-session";
  return createHmac("sha256", scope).update(`ratnagam-admin:${password}`).digest("hex");
}

function sha256(value: string) {
  return createHmac("sha256", "ratnagam-compare").update(value).digest();
}

function matchesSecret(candidate: string, expected: string) {
  if (!candidate || !expected || candidate.length > 256) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

function signPayload(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function createSessionToken(secret: string) {
  const payload = Buffer.from(JSON.stringify({
    u: username,
    exp: Date.now() + sessionLifetime * 1000,
  })).toString("base64url");
  return `${payload}.${signPayload(payload, secret)}`;
}

function verifySessionToken(token: string, secret: string) {
  const dot = token.indexOf(".");
  if (dot <= 0 || dot === token.length - 1) return false;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expectedSig = signPayload(payload, secret);
  if (signature.length !== expectedSig.length) return false;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { u?: string; exp?: number };
    return data.u === username && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function readAdminSession() {
  const secret = signingSecret();
  if (!secret) return null;
  const candidate = (await cookies()).get(sessionCookie)?.value;
  if (!candidate || candidate.length > 512) return null;
  if (!verifySessionToken(candidate, secret)) return null;
  return { username };
}

export async function getPortfolioAdmin() {
  return readAdminSession();
}

export async function signInAdmin(name: string, password: string) {
  const expected = configuredPassword();
  const secret = signingSecret();
  if (!expected || !secret) return { error: "setup" } as const;

  const now = Date.now();
  const state = failedAttempts.get(username);
  if (state && state.blockedUntil > now) return { error: "locked" } as const;

  if (name !== username || !matchesSecret(password, expected)) {
    const failures = state && !state.blockedUntil ? state.failures + 1 : 1;
    failedAttempts.set(username, {
      failures,
      blockedUntil: failures >= 5 ? now + lockDuration : 0,
    });
    return { error: "invalid" } as const;
  }

  failedAttempts.delete(username);
  return { token: createSessionToken(secret) } as const;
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
