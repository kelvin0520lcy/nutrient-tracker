import { Resvg } from "@resvg/resvg-js";
import { mkdirSync, writeFileSync } from "node:fs";
import { mark } from "./brand.mjs";

const out = new URL("../apps/mobile/assets/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, adaptive] of [
  ["daily-plate", false],
  ["foreground", true],
]) {
  const png = new Resvg(mark(adaptive)).render().asPng();
  writeFileSync(new URL(name + ".png", out), png);
}
