import { handle, type Config } from "./gateway.ts";
const env = (name: string) => Deno.env.get(name) ?? "";
function config(): Config | null {
  if (env("PLATE_SCAN_ENABLED") !== "true") return null;
  try {
    const url = env("SUPABASE_URL"),
      key = JSON.parse(env("SUPABASE_SECRET_KEYS")).default,
      publicKey = JSON.parse(env("SUPABASE_PUBLISHABLE_KEYS")).default;
    const model = env("PLATE_MODEL"),
      token = env("OPENAI_API_KEY");
    const maxInput = Number(env("PLATE_INPUT_BOUND")),
      inRate = Number(env("PLATE_INPUT_USD_PER_MILLION")),
      outRate = Number(env("PLATE_OUTPUT_USD_PER_MILLION"));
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
    return null;
  }
}
Deno.serve((req) => handle(req, config()));
