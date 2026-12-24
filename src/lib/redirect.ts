// Set by the proxy, since server components can't read the current path.
export const PATHNAME_HEADER = "x-pathname";

export function loginPath(from: string | null): string {
  return from ? `/login?from=${encodeURIComponent(from)}` : "/login";
}

// `from` is untrusted: only allow paths on this site.
export function safeRedirectPath(from: unknown): string {
  if (typeof from !== "string" || !from.startsWith("/")) return "/";

  const base = "http://localhost";
  let url: URL;
  try {
    // Parse like a browser would, to catch "//evil.com" and its variants.
    url = new URL(from, base);
  } catch {
    return "/";
  }

  const path = url.pathname + url.search;
  if (url.origin !== base || path.startsWith("//") || url.pathname === "/login") return "/";
  return path;
}
