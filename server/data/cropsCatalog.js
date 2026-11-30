import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const CROPS_CATALOG = JSON.parse(
  fs.readFileSync(path.join(here, "crops_catalog.json"), "utf8")
);

export function findCropByName(name) {
  if (!name) return null;
  const target = String(name).trim().toLowerCase();
  return CROPS_CATALOG.find(
    (c) => c.id.toLowerCase() === target || c.name.toLowerCase() === target || c.name.toLowerCase().includes(target)
  ) || null;
}
