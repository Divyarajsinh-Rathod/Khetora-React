import { useEffect, useState } from "react";
import { ExternalLink, Landmark, Radio } from "lucide-react";
import { getSchemes } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const FALLBACK_TICKER_SCHEMES = [
  { id: "pm-kisan", shortName: "PM-KISAN", officialUrl: "https://pmkisan.gov.in", sourceDomain: "pmkisan.gov.in", lastVerified: "2026-11-30" },
  { id: "pmfby", shortName: "PMFBY", officialUrl: "https://pmfby.gov.in", sourceDomain: "pmfby.gov.in", lastVerified: "2026-11-30" },
  { id: "soil-health-card", shortName: "Soil Health Card", officialUrl: "https://soilhealth.dac.gov.in", sourceDomain: "soilhealth.dac.gov.in", lastVerified: "2026-11-30" },
  { id: "pmksy", shortName: "PMKSY", officialUrl: "https://pmksy.gov.in", sourceDomain: "pmksy.gov.in", lastVerified: "2026-11-30" },
  { id: "enam", shortName: "e-NAM", officialUrl: "https://enam.gov.in", sourceDomain: "enam.gov.in", lastVerified: "2026-11-30" }
];

export default function SchemeTicker({ onOpenSchemes }) {
  const { t } = useI18n();
  const [schemes, setSchemes] = useState(FALLBACK_TICKER_SCHEMES);
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [liveStatus, setLiveStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getSchemes()
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.schemes) && res.schemes.length) setSchemes(res.schemes);
        if (Array.isArray(res.liveUpdates)) setLiveUpdates(res.liveUpdates);
        setLiveStatus(res.liveFeedStatus || "unavailable");
      })
      .catch(() => {
        if (active) setLiveStatus("unavailable");
      });
    return () => { active = false; };
  }, []);

  const tickerItems = [
    ...liveUpdates.map((item) => ({
      id: item.id,
      badge: t("ticker.liveLabel"),
      title: item.title,
      meta: item.pubDate ? item.pubDate.slice(0, 16) : item.sourceDomain,
      url: item.officialUrl,
      isLive: true
    })),
    ...schemes.map((s) => {
      const translatedName = t(`schemes.items.${s.id}.name`);
      const translatedSummary = t(`schemes.items.${s.id}.summary`);
      const name = translatedName && !translatedName.startsWith("schemes.items") ? translatedName : s.shortName;
      const summary = translatedSummary && !translatedSummary.startsWith("schemes.items") ? translatedSummary : s.tickerSummary || "";
      return {
        id: s.id,
        badge: s.sourceDomain,
        title: `${s.shortName || name}: ${summary || name}`,
        meta: s.lastVerified,
        url: s.officialUrl,
        isLive: false
      };
    })
  ];

  const renderTrack = (prefix) =>
    tickerItems.map((item) => (
      <a
        key={`${prefix}-${item.id}`}
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="ticker-item"
        title={t("ticker.clickHint")}
      >
        <span className={`ticker-source-chip ${item.isLive ? "is-live" : ""}`}>
          {item.isLive && <Radio size={11} aria-hidden="true" />}
          {item.badge}
        </span>
        <span className="ticker-text">{item.title}</span>
        {item.meta && <span className="ticker-date">({item.meta})</span>}
        <ExternalLink size={12} className="ticker-ext" aria-hidden="true" />
      </a>
    ));

  return (
    <div className="scheme-ticker-bar" role="region" aria-label={t("ticker.govtBadge")}>
      <div className="scheme-ticker-label">
        <Landmark size={14} aria-hidden="true" />
        <span>{t("ticker.govtBadge")}</span>
        {liveStatus === "live" && <span className="ticker-live-dot" title="PIB Live RSS" />}
      </div>

      <div className="scheme-ticker-viewport">
        <div className="scheme-ticker-track-ltr">
          <div className="scheme-ticker-group">{renderTrack("a")}</div>
          <div className="scheme-ticker-group" aria-hidden="true">{renderTrack("b")}</div>
        </div>
      </div>

      <button type="button" className="scheme-ticker-all-btn" onClick={onOpenSchemes}>
        {t("ticker.allSchemes")} →
      </button>
    </div>
  );
}
