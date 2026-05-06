const DEFAULT_PUBLIC_API_URL = "http://localhost:3000";
const PUBLIC_PROXY_PREFIX = "/api/proxy";

export const PUBLIC_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_PUBLIC_API_URL;

export const buildPublicApiUrl = (path: string) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (typeof window !== "undefined") {
    return `${PUBLIC_PROXY_PREFIX}${normalizedPath}`;
  }

  return `${PUBLIC_API_BASE_URL}${normalizedPath}`;
};
