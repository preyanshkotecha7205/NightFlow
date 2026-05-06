"use client";

export type PublicAuthUser = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
};

export type PublicAuthSession = {
  token: string;
  user: PublicAuthUser;
};

const SESSION_KEY = "nightflow.public.session";

export const readPublicSession = (): PublicAuthSession | null => {
  if (typeof window === "undefined") return null;

  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as PublicAuthSession;
    if (parsed?.token && parsed?.user?.id) {
      return parsed;
    }
  } catch (error) {
    console.warn("Failed to parse public session", error);
  }

  return null;
};

export const persistPublicSession = (session: PublicAuthSession | null) => {
  if (typeof window === "undefined") return;

  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem("nightflow_token");
    return;
  }

  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.localStorage.setItem("nightflow_token", session.token);
};

export const clearPublicSession = () => {
  persistPublicSession(null);
};

export const isPublicStaffUser = (role?: string | null) =>
  role === "VENUE_OWNER" || role === "ADMIN";

export const buildPublicAuthHeaders = (headers?: HeadersInit) => {
  const nextHeaders = new Headers(headers || {});
  const session = readPublicSession();

  if (session?.token && !nextHeaders.has("Authorization")) {
    nextHeaders.set("Authorization", `Bearer ${session.token}`);
  }

  return nextHeaders;
};
