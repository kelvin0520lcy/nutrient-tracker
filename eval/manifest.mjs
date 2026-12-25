export const groups = ["packaged", "home", "single", "mixed"];
export function validate(cases) {
  const ids = new Set(),
    families = new Map();
  for (const row of cases) {
    const { id, family, group, split } = row;
    if (
      !id ||
      !family ||
      ids.has(id) ||
      !groups.includes(group) ||
      !["dev", "held"].includes(split)
    )
      throw Error("Invalid or duplicate case");
    if (families.has(family) && families.get(family) !== split)
      throw Error("Recipe family crosses splits");
    ids.add(id);
    families.set(family, split);
  }
  for (const group of groups) {
    const rows = cases.filter((row) => row.group === group);
    if (
      rows.length !== 25 ||
      rows.filter((row) => row.split === "dev").length !== 10
    )
      throw Error("Expected 10 development and 15 held-out cases per group");
  }
}
export function report(results) {
  const usable = results.filter((r) => r.usable).length;
  return {
    attempts: results.length,
    usable,
    coverage: results.length ? usable / results.length : null,
  };
}
