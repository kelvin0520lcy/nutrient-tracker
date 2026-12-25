type Environment = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEYS?: string;
};

export async function health(
  request: Request,
  env: Environment,
  send: typeof fetch = fetch,
): Promise<Response> {
  const headers = { "cache-control": "no-store" };
  if (request.method !== "GET")
    return new Response(null, {
      status: 405,
      headers: { ...headers, allow: "GET" },
    });
  const unavailable = () =>
    Response.json({ status: "unavailable" }, { status: 503, headers });
  try {
    const key = JSON.parse(env.SUPABASE_PUBLISHABLE_KEYS ?? "{}")?.default;
    if (!env.SUPABASE_URL || typeof key !== "string" || !key)
      return unavailable();
    const response = await send(
      new URL("/rest/v1/rpc/plate_version", env.SUPABASE_URL).href,
      {
        headers: { apikey: key },
        redirect: "error",
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!response.ok || (await response.json()) !== 1) return unavailable();
    return Response.json({ status: "ok", version: 1 }, { headers });
  } catch {
    return unavailable();
  }
}
