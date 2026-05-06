import { NextRequest } from "next/server";

const DEFAULT_PUBLIC_API_URL = "http://localhost:3000";

const getBackendBaseUrl = () =>
  process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_PUBLIC_API_URL;

const buildTargetUrl = (request: NextRequest, pathSegments: string[]) => {
  const baseUrl = getBackendBaseUrl().replace(/\/+$/, "");
  const pathname = pathSegments.join("/");
  const search = request.nextUrl.search || "";
  return `${baseUrl}/${pathname}${search}`;
};

const filterRequestHeaders = (request: NextRequest) => {
  const headers = new Headers();

  for (const [key, value] of request.headers.entries()) {
    const lowerKey = key.toLowerCase();
    if (["host", "connection", "content-length"].includes(lowerKey)) continue;
    headers.set(key, value);
  }

  return headers;
};

const filterResponseHeaders = (headers: Headers) => {
  const nextHeaders = new Headers(headers);
  nextHeaders.delete("content-length");
  nextHeaders.delete("content-encoding");
  nextHeaders.delete("transfer-encoding");
  return nextHeaders;
};

const proxyRequest = async (
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) => {
  const { path } = await context.params;
  const targetUrl = buildTargetUrl(request, path);

  const init: RequestInit = {
    method: request.method,
    headers: filterRequestHeaders(request),
    redirect: "manual",
  };

  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    init.body = await request.text();
  }

  try {
    const upstreamResponse = await fetch(targetUrl, init);
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: filterResponseHeaders(upstreamResponse.headers),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Backend request failed";

    return Response.json(
      {
        error: "Backend unavailable",
        details: message,
        targetUrl,
      },
      { status: 502 }
    );
  }
};

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
