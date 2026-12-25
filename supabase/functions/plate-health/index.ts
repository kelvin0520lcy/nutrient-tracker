import { health } from "./health.ts";

Deno.serve((request) =>
  health(request, {
    SUPABASE_URL: Deno.env.get("SUPABASE_URL"),
    SUPABASE_PUBLISHABLE_KEYS: Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"),
  }),
);
