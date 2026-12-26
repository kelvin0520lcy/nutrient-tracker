import jpeg from "jpeg-js";
import { request, cleanJpeg } from "../../../packages/contracts/src/index.ts";
import { analyse, charge, maxOutput, type Provider } from "./provider.ts";
export type Config = Provider & { url: string; key: string; publicKey: string };
const reject = (status: number) =>
  Response.json(
    { error: "unavailable" },
    { status, headers: { "cache-control": "no-store" } },
  );
async function read(req: Request) {
  const reader = req.body?.getReader();
  if (
    !reader ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    throw Error();
  const chunks = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > 1334000) {
      await reader.cancel();
      throw Error();
    }
    chunks.push(value);
  }
  const data = request.parse(JSON.parse(await new Blob(chunks).text()));
  const bytes = Uint8Array.from(atob(data.image), (c) => c.charCodeAt(0));
  if (cleanJpeg(bytes).length !== bytes.length) throw Error();
  jpeg.decode(bytes, {
    useTArray: true,
    tolerantDecoding: false,
    maxResolutionInMP: 1.05,
    maxMemoryUsageInMB: 32,
  });
  return data;
}
export async function handle(
  req: Request,
  cfg: Config | null,
  send: typeof fetch = fetch,
): Promise<Response> {
  if (req.method !== "POST") return reject(405);
  if (!cfg) return reject(503);
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return reject(401);
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(13500)]);
  let stage = "identity";
  try {
    const identity = await send(cfg.url + "/auth/v1/user", {
      headers: { apikey: cfg.publicKey, authorization: auth },
      signal,
      redirect: "error",
    });
    if (!identity.ok) return reject(401);
    const user = await identity.json();
    if (!user.id || user.is_anonymous) return reject(403);
    const data = await read(req).catch(() => null);
    if (!data) return reject(400);
    const actor = user.id,
      ticket = data.id;
    async function rpc(name: string, fields: object, timeout: AbortSignal) {
      const response = await send(cfg!.url + "/rest/v1/rpc/" + name, {
        method: "POST",
        redirect: "error",
        signal: timeout,
        headers: { apikey: cfg!.key, "Content-Type": "application/json" },
        body: JSON.stringify({ actor, ticket, ...fields }),
      });
      if (!response.ok) throw Error("Unavailable");
      return response.json();
    }
    if (signal.aborted) return reject(408);
    stage = "reservation";
    const status = await rpc(
      "reserve_scan",
      { snapshot: cfg.model, ceiling: charge(cfg, cfg.maxInput, maxOutput) },
      signal,
    );
    if (status !== "reserved")
      return reject(
        status === "duplicate"
          ? 409
          : status === "denied"
            ? 403
            : status === "disabled"
              ? 503
              : 429,
      );
    if (signal.aborted) return reject(408);
    stage = "provider";
    const receipt = await analyse(cfg, data.mode, data.image, send, signal);
    stage = "settlement";
    const settled = await rpc(
      "settle_scan",
      {
        cost: receipt.cost,
        tokens_in: receipt.input,
        tokens_out: receipt.output,
      },
      AbortSignal.timeout(2000),
    );
    if (settled !== true) return reject(503);
    stage = "response validation";
    const result = receipt.read();
    if (!result) return reject(422);
    const level = req.headers.get("x-plate-details");
    const payload =
      result.mode !== "plate" || level === "2"
        ? result
        : {
            version: result.version,
            mode: result.mode,
            ...(level === "1"
              ? { dish: result.dish, portion: result.portion }
              : {}),
            items: result.items.map(
              ({
                name,
                grams,
                preparation,
                kcalPer100,
                proteinPer100,
                carbsPer100,
                fatPer100,
                alternative,
                confidence,
              }) => ({
                name,
                grams,
                preparation,
                kcalPer100,
                proteinPer100,
                alternative,
                confidence,
                ...(level === "1" ? { carbsPer100, fatPer100 } : {}),
              }),
            ),
          };
    return Response.json(payload, {
      headers: { "cache-control": "no-store" },
    });
  } catch {
    console.warn("Scan failed during " + stage);
    return reject(signal.aborted ? 504 : 502);
  }
}
