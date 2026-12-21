import { API_URL } from "@/lib/api-url";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";

const FORWARDED_HEADERS = ["cookie", "content-type", "content-length"];

/**
 * Passes a driver on to the API while it arrives. The rewrite in next.config.ts, which serves all other
 * API calls, keeps the body in memory and cuts it off at 10 MB. The API does all the checks.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/admin/products/[id]/downloads">,
) {
  if (!request.headers.get("cookie")?.includes(SESSION_COOKIE)) {
    return new Response(null, { status: 401 });
  }

  const { id } = await params;
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const init: RequestInit & { duplex: "half" } = {
    method: "POST",
    headers,
    body: request.body,
    signal: request.signal,
    // Needed to send a body that is still arriving.
    duplex: "half",
  };
  const response = await fetch(
    `${API_URL}/api/admin/products/${encodeURIComponent(id)}/downloads`,
    init,
  );
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type":
        response.headers.get("content-type") ?? "application/json",
    },
  });
}
