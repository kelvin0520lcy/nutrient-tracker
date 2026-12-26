import { handle, type Config } from "./gateway.ts";
const env = (name: string) => Deno.env.get(name) ?? "";
function config(): Config | null {
  if (env("PLATE_SCAN_ENABLED") === "false") return null;
  try {
    if (!env("OPENAI_API_KEY")) {
      console.warn("Scan provider unconfigured");
      return null;
    }
    const url = env("SUPABASE_URL"),
      key = JSON.parse(env("SUPABASE_SECRET_KEYS")).default,
      publicKey = JSON.parse(env("SUPABASE_PUBLISHABLE_KEYS")).default;
    const model = "gpt-5.4-mini-2026-03-17",
      token = env("OPENAI_API_KEY");
    const maxInput = 8192,
      inRate = 0.75,
      outRate = 4.5;
    if (
      !url ||
      !key ||
      !publicKey ||
      !token ||
      !/-\d{4}-\d\d-\d\d$/.test(model) ||
      !Number.isSafeInteger(maxInput) ||
      ![maxInput, inRate, outRate].every((n) => Number.isFinite(n) && n > 0)
    )
      return null;
    return { url, key, publicKey, model, token, maxInput, inRate, outRate };
  } catch {
    console.warn("Scan backend configuration missing");
    return null;
  }
}
Deno.serve((req) => handle(req, config()));
