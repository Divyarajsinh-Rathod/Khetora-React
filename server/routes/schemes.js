import { Router } from "express";
import { LAST_SCHEME_VERIFICATION, VERIFIED_SCHEMES } from "../data/schemes.js";

const router = Router();
const PIB_RSS_URL = "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3";
const AGRI_REGEX = /(agricultur|farmer|kisan|crop|kharif|rabi|icar|fasal|pm-kisan|pmfby|pmksy|horticulture|irrigation|fertilis|fertiliz|msp|soil health|mandi|e-nam|millet|seed|कृषि|किसान|फसल|खरीफ|रबी|सिंचाई|उर्वरक|बागवानी|मंडी|मिट्टी)/i;

let rssCache = {
  fetchedAt: 0,
  status: "uninitialized",
  items: []
};

function decodeEntities(text = "") {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(xmlBlock, tag) {
  const match = xmlBlock.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? decodeEntities(match[1]) : "";
}

async function fetchPibAgricultureUpdates() {
  const now = Date.now();
  if (now - rssCache.fetchedAt < 30 * 60 * 1000 && rssCache.status !== "uninitialized") {
    return rssCache;
  }

  try {
    const response = await fetch(PIB_RSS_URL, {
      signal: AbortSignal.timeout(12000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; KhetoraAI/4.0)",
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8"
      }
    });
    if (!response.ok) throw new Error(`PIB RSS HTTP ${response.status}`);
    const xml = await response.text();
    const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
    const filtered = [];

    for (const block of itemMatches) {
      const title = extractTag(block, "title");
      const link = extractTag(block, "link");
      const pubDate = extractTag(block, "pubDate");
      const description = extractTag(block, "description");
      if (!title || !link || !link.startsWith("https://")) continue;
      if (!AGRI_REGEX.test(`${title} ${description}`)) continue;
      filtered.push({
        id: `pib-${Buffer.from(link).toString("base64url").slice(0, 12)}`,
        title,
        summary: description.slice(0, 220),
        officialUrl: link,
        pubDate: pubDate || null,
        sourceName: "Press Information Bureau (PIB), Govt. of India",
        sourceDomain: "pib.gov.in"
      });
      if (filtered.length >= 6) break;
    }

    rssCache = {
      fetchedAt: now,
      status: filtered.length > 0 ? "live" : "live_no_agri_items",
      items: filtered
    };
  } catch (error) {
    rssCache = {
      fetchedAt: now,
      status: "unavailable",
      error: error.message,
      items: rssCache.items || []
    };
  }
  return rssCache;
}

router.get("/", async (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

  const schemes = VERIFIED_SCHEMES.filter((s) => {
    if (category && category !== "all" && s.category !== category) return false;
    if (search) {
      const hay = `${s.shortName} ${s.name} ${s.summary} ${s.ministry} ${s.benefits}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const liveFeed = await fetchPibAgricultureUpdates();

  res.json({
    schemes,
    lastVerified: LAST_SCHEME_VERIFICATION,
    liveUpdates: liveFeed.items,
    liveFeedStatus: liveFeed.status,
    liveFeedCheckedAt: liveFeed.fetchedAt ? new Date(liveFeed.fetchedAt).toISOString() : null
  });
});

export default router;
