import { request, parseResult } from "@diary/contracts";
import type { Login } from "../features/capture/model";
const testing = "https://quvnezsmmuzcgswteott.supabase.co";
export function scanClient(
  key: string | undefined,
  uuid: () => string,
  send: typeof fetch = fetch,
): Login | undefined {
  if (!key?.startsWith("sb_publishable_")) return undefined;
  const headers = { "Content-Type": "application/json", apikey: key };
  return async (email, password, signal) => {
    const login = await send(testing + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({ email: email.trim(), password }),
    });
    if (!login.ok) throw Error("Sign in failed");
    const token = (await login.json()).access_token;
    if (!token || typeof token !== "string") throw Error("No session");
    return async (mode, image, signal) => {
      const body = request.parse({ version: 1, id: uuid(), mode, image });
      const reply = await send(testing + "/functions/v1/scan", {
        method: "POST",
        headers: { ...headers, Authorization: "Bearer " + token },
        signal,
        body: JSON.stringify(body),
      });
      if (!reply.ok)
        throw Error(
          "Scan: " +
            ((
              {
                401: "Sign in again.",
                403: "Pilot access hasn’t been granted.",
                429: "Scan limit reached. Use offline portions.",
                503: "GPT is offline. Use the local estimate.",
              } as Record<number, string>
            )[reply.status] ??
              "No reliable result. Retake or use manual entry."),
        );
      return parseResult(mode, await reply.json());
    };
  };
}
