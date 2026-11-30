import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getLanguageMeta, SUPPORTED_LANGUAGES } from "./languages.js";
import en from "./locales/en.js";

const LOCALE_LOADERS = {
  hi: () => import("./locales/hi.js"),
  gu: () => import("./locales/gu.js"),
  kn: () => import("./locales/kn.js"),
  ta: () => import("./locales/ta.js"),
  te: () => import("./locales/te.js"),
  mr: () => import("./locales/mr.js"),
  bn: () => import("./locales/bn.js"),
  ml: () => import("./locales/ml.js"),
  pa: () => import("./locales/pa.js")
};

const VALID_CODES = new Set(["en", ...Object.keys(LOCALE_LOADERS)]);
const LanguageContext = createContext(null);

function resolvePath(obj, dotKey) {
  if (!obj || !dotKey) return undefined;
  return dotKey.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(text, vars = {}) {
  if (typeof text !== "string") return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ""));
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem("khetoraLang");
    return saved && VALID_CODES.has(saved) ? saved : "en";
  });
  const [loadedDicts, setLoadedDicts] = useState({ en });

  const meta = useMemo(() => getLanguageMeta(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = meta.code;
    localStorage.setItem("khetoraLang", meta.code);
    if (meta.code !== "en" && !loadedDicts[meta.code] && LOCALE_LOADERS[meta.code]) {
      LOCALE_LOADERS[meta.code]().then((mod) => {
        setLoadedDicts((prev) => ({ ...prev, [meta.code]: mod.default }));
      });
    }
  }, [meta, loadedDicts]);

  const setLang = useCallback(async (nextLang) => {
    if (!VALID_CODES.has(nextLang)) return;
    if (nextLang !== "en" && !loadedDicts[nextLang] && LOCALE_LOADERS[nextLang]) {
      const mod = await LOCALE_LOADERS[nextLang]();
      setLoadedDicts((prev) => ({ ...prev, [nextLang]: mod.default }));
    }
    setLangState(nextLang);
    localStorage.setItem("khetoraLang", nextLang);
    fetch("/api/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: nextLang })
    }).catch(() => {});
  }, [loadedDicts]);

  const t = useCallback(
    (key, vars) => {
      const activeDict = loadedDicts[lang] || en;
      const val = resolvePath(activeDict, key) ?? resolvePath(en, key);
      if (val === undefined) return key;
      return typeof val === "string" ? interpolate(val, vars) : val;
    },
    [lang, loadedDicts]
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      languages: SUPPORTED_LANGUAGES,
      locale: meta.bcp47,
      speechLang: meta.speechLang,
      languageMeta: meta
    }),
    [lang, setLang, t, meta]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider");
  return ctx;
}
