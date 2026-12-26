import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, normalize, dirname } from "node:path";
import ts from "typescript";

const graph = new Map();
const core = "packages/core/src/";
const mobile = "apps/mobile/src/";
for (const root of [core, mobile, "apps/mobile/app/"]) {
  for (const name of readdirSync(root, { recursive: true })) {
    if (/\.(tsx?|json)$/.test(name)) graph.set(join(root, name), []);
  }
}
function check(file, spec) {
  if (file.startsWith(core) && !spec.startsWith("."))
    throw Error("Core cannot depend on " + spec);
  if (spec === "@diary/contracts") return;
  if (spec === "@diary/core") return core + "index.ts";
  if (!spec.startsWith(".")) {
    if (spec.startsWith("@diary/"))
      throw Error("Use a public workspace entry point");
    if (file.includes("/features/") && spec.startsWith("expo-"))
      throw Error("Use a platform adapter in " + file);
    return;
  }
  const base = normalize(join(dirname(file), spec));
  if (
    file.startsWith(mobile) &&
    base.startsWith("apps/mobile/assets/") &&
    base.endsWith(".png") &&
    existsSync(base)
  )
    return;
  const dest = [
    base,
    base + ".ts",
    base + ".tsx",
    base + "/index.ts",
    base + "/index.tsx",
  ].find((p) => graph.has(p));
  if (!dest) throw Error("Unresolved local dependency " + file + " -> " + spec);
  if (file.startsWith(core) !== dest.startsWith(core))
    throw Error("Workspace boundary violation in " + file);
  if (
    !file.includes("/bootstrap/") &&
    !file.includes("/platform/") &&
    dest.includes("/platform/")
  )
    throw Error("Platform imports belong in bootstrap");
  const feature = dest.match(/\/features\/([^/]+)\//)?.[1];
  if (
    feature &&
    !file.includes("/features/" + feature + "/") &&
    !dest.endsWith("/index.ts") &&
    !dest.endsWith("/index.tsx") &&
    !dest.endsWith("/model.ts")
  )
    throw Error("Private feature import in " + file);
  return dest;
}
for (const [file, edges] of graph) {
  const imports = ts.preProcessFile(
    readFileSync(file, "utf8"),
    true,
    true,
  ).importedFiles;
  for (const item of imports) {
    const dest = check(file, item.fileName);
    if (dest) edges.push(dest);
  }
}
const seen = new Set(),
  active = new Set();
function visit(file) {
  if (active.has(file)) throw Error("Circular dependency through " + file);
  if (seen.has(file)) return;
  active.add(file);
  for (const dep of graph.get(file)) visit(dep);
  active.delete(file);
  seen.add(file);
}
for (const file of graph.keys()) visit(file);
console.log("Module boundaries and imports checked:", graph.size, "files");
