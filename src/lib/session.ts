import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { loginPath, PATHNAME_HEADER } from "@/lib/redirect";

export const SESSION_COOKIE_NAME = "session";
const DAY_MS = 24 * 60 * 60 * 1000;
// 30 days, could change to whatever I want later.
const REMEMBERED_SESSION_MS = 30 * DAY_MS;
// Caps sessions in browsers that are never closed.
const UNREMEMBERED_SESSION_MS = DAY_MS;

function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export async function startSession(userId: string, { remember }: { remember: boolean }) {
  const token = generateSessionToken();
  const expiresAt = new Date(
    Date.now() + (remember ? REMEMBERED_SESSION_MS : UNREMEMBERED_SESSION_MS)
  );

  await prisma.session.create({
    data: { id: token, userId, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // No expiry makes it a browser-session cookie.
    ...(remember ? { expires: expiresAt } : {}),
  });
}

export async function deleteSession(token: string) {
  await prisma.session.deleteMany({ where: { id: token } });
}

// Resolves the session cookie to a userId, validated against the database
// (not just presence, unlike the proxy's redirect check) — the only trusted
// source of "who is making this request" for API routes that mutate data.
// cache() lets a layout and page share one lookup.
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({ where: { id: token } });
  if (!session || session.expiresAt < new Date()) return null;

  return session.userId;
});

// Call in every signed-in page: a check in the layout wouldn't re-run on client-side navigation.
export async function requireUserId(): Promise<string> {
  const userId = await getCurrentUserId();
  if (!userId) redirect(loginPath((await headers()).get(PATHNAME_HEADER)));
  return userId;
}

export async function requireUser(): Promise<{ name: string; email: string }> {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });
  if (!user) redirect("/login");
  return user;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
