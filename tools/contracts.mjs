import { schema, request } from "../packages/contracts/src/index.ts";
import { z } from "zod";
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
const path = "packages/contracts/v1.json";
const content = await format(
  JSON.stringify({
    request: z.toJSONSchema(request),
    plate: schema("plate"),
    label: schema("label"),
  }),
  { parser: "json" },
);
if (process.argv.includes("--write")) writeFileSync(path, content);
else if (readFileSync(path, "utf8") !== content)
  throw Error("Regenerate scan schemas with node tools/contracts.mjs --write");
