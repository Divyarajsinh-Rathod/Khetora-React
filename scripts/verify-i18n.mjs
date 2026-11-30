import en from "../src/i18n/locales/en.js";
import hi from "../src/i18n/locales/hi.js";
import gu from "../src/i18n/locales/gu.js";
import kn from "../src/i18n/locales/kn.js";
import ta from "../src/i18n/locales/ta.js";
import te from "../src/i18n/locales/te.js";
import mr from "../src/i18n/locales/mr.js";
import bn from "../src/i18n/locales/bn.js";
import ml from "../src/i18n/locales/ml.js";
import pa from "../src/i18n/locales/pa.js";

const locales = { en, hi, gu, kn, ta, te, mr, bn, ml, pa };

function flattenKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) {
      keys.push(path);
      if (v.length === 0) throw new Error(`Empty array at ${path}`);
    } else if (v && typeof v === "object") {
      keys.push(...flattenKeys(v, path));
    } else {
      keys.push(path);
      if (typeof v !== "string" || !v.trim()) throw new Error(`Empty string at ${path}`);
    }
  }
  return keys;
}

const enKeys = new Set(flattenKeys(en));
let failed = false;

for (const [code, dict] of Object.entries(locales)) {
  const keys = new Set(flattenKeys(dict));
  const missing = [...enKeys].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !enKeys.has(k));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`[${code}] Missing: ${missing.join(", ")} | Extra: ${extra.join(", ")}`);
  } else {
    console.log(`[${code}] OK (${keys.size} keys verified)`);
  }
}

if (failed) process.exit(1);
console.log("All 10 language dictionaries passed 100% key parity!");
