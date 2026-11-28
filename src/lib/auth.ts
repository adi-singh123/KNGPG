import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const COOKIE = "kng_owner_session";
const SESSION_TTL = 60 * 60 * 8;

function signingKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function createOwnerSession(owner: { id: string; email: string }) {
  const token = await new SignJWT({ email: owner.email })
    .setProtectedHeader({ alg: "HS256" }).setSubject(owner.id).setIssuedAt()
    .setExpirationTime("8h").sign(signingKey());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_TTL });
}

export async function getOwnerSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return await db.owner.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, displayName: true } });
  } catch {
    return null;
  }
}

export async function endOwnerSession() {
  (await cookies()).delete(COOKIE);
}
