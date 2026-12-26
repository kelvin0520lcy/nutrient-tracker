import { request, parseResult } from "@diary/contracts";
import type { Login, Scanner } from "../features/capture/model";
const testing = "https://quvnezsmmuzcgswteott.supabase.co";
export function scanClient(
  key: string | undefined,
  uuid: () => string,
  send: typeof fetch = fetch,
  vault?: { read: () => string | null; write: (value: string) => void },
): Login | undefined {
  if (!key?.startsWith("sb_publishable_")) return undefined;
  const headers = { "Content-Type": "application/json", apikey: key };

  let access = "",
    expires = 0,
    generation = 0;
  // Match the ledger's Singapore calendar without depending on the phone's zone.
  const pilotDay = () => Math.floor((Date.now() + 8 * 3600000) / 86400000);
  let limitedDay: number | undefined;
  let refreshing: Promise<void> | undefined;
  function signOut() {
    generation++;
    limitedDay = undefined;
    access = "";
    expires = 0;
    refreshing = undefined;
    vault?.write("");
  }
  async function authenticate(
    payload: { email: string; password: string } | { refresh_token: string },
    signal: AbortSignal,
  ) {
    const id = generation;
    const refresh = "refresh_token" in payload;
    const response = await send(
      testing +
        "/auth/v1/token?grant_type=" +
        (refresh ? "refresh_token" : "password"),
      {
        method: "POST",
        headers,
        signal,
        body: JSON.stringify(payload),
      },
    );
    if (id !== generation) throw Error("Signed out");
    if (!response.ok) {
      if (refresh && [400, 401, 403].includes(response.status)) {
        signOut();
        throw Error("Scan: Session expired. Sign in again.");
      }
      throw Error("Authentication unavailable");
    }
    const data = await response.json();
    if (
      id !== generation ||
      signal.aborted ||
      typeof data.access_token !== "string" ||
      !data.access_token
    )
      throw Error("No session");
    if (vault) {
      if (typeof data.refresh_token !== "string" || !data.refresh_token)
        throw Error("Missing refresh token");
      vault.write(data.refresh_token);
    }
    access = data.access_token;
    expires = Date.now() + (Number(data.expires_in ?? 3600) - 60) * 1000;
  }
  function scanner(): Scanner {
    const id = generation;
    return async (mode, image, signal) => {
      if (id !== generation || signal.aborted) throw Error("Cancelled");
      const day = pilotDay();
      if (limitedDay === day)
        throw Error("Scan: Scan limit reached. Use offline portions.");
      if (!access || Date.now() >= expires) {
        const refresh_token = vault?.read();
        if (!refresh_token) throw Error("Scan: Sign in again.");
        const job = (refreshing ??= authenticate({ refresh_token }, signal));
        try {
          await job;
        } finally {
          if (refreshing === job) refreshing = undefined;
        }
      }
      if (id !== generation || signal.aborted) throw Error("Cancelled");
      const token = access;
      const body = request.parse({ version: 1, id: uuid(), mode, image });
      const reply = await send(testing + "/functions/v1/scan", {
        method: "POST",
        headers: {
          ...headers,
          "x-plate-details": "1",
          Authorization: "Bearer " + token,
        },
        signal,
        body: JSON.stringify(body),
      });
      if (id !== generation) throw Error("Signed out");
      if (reply.status === 429) limitedDay = day;
      if (reply.status === 401) expires = 0;
      if (!reply.ok)
        throw Error(
          "Scan: " +
            ((
              {
                400: "Unsupported photo format. Take a fresh photo.",
                401: "Sign in again.",
                408: "The scan timed out.",
                409: "This shot was already submitted.",
                422:
                  mode === "plate"
                    ? "GPT couldn’t identify food in this crop."
                    : "The nutrition label was unclear.",
                502: "The analysis service couldn’t complete this scan.",
                504: "GPT timed out.",
                403: "Pilot access hasn’t been granted.",
                429: "Scan limit reached. Use offline portions.",
                503: "GPT is offline. Use the local estimate.",
              } as Record<number, string>
            )[reply.status] ?? "The scan service is unavailable."),
        );
      return parseResult(mode, await reply.json());
    };
  }

  const login: Login = async (email, password, signal) => {
    await authenticate({ email: email.trim(), password }, signal);
    return scanner();
  };
  login.resume = () => {
    try {
      return access || vault?.read() ? scanner() : undefined;
    } catch {
      return undefined;
    }
  };
  login.signOut = signOut;
  return login;
}
