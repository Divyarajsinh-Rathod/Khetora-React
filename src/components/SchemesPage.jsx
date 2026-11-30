import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Landmark, Radio, Search } from "lucide-react";
import { getSchemes } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const CATEGORIES = [
  "all", "income_support", "crop_insurance", "soil_health", "irrigation",
  "market_access", "credit", "organic_farming", "horticulture", "infrastructure"
];

export default function SchemesPage() {
  const { t } = useI18n();
  const [schemes, setSchemes] = useState([]);
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [liveStatus, setLiveStatus] = useState("loading");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getSchemes({ category, search })
      .then((res) => {
        if (!active) return;
        setSchemes(res.schemes || []);
        setLiveUpdates(res.liveUpdates || []);
        setLiveStatus(res.liveFeedStatus || "unavailable");
      })
      .catch(() => {
        if (active) setLiveStatus("unavailable");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [category, search]);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("schemes.kicker")}</p>
          <h1>{t("schemes.title")}</h1>
          <p>{t("schemes.subtitle")}</p>
        </div>
        <div className="weather-source-pill">
          <Landmark size={14} aria-hidden="true" /> Official .gov.in Sources
        </div>
      </section>

      <section className="panel module-card">
        <div className="panel-heading">
          <div>
            <p className="section-kicker">
              <Radio size={13} aria-hidden="true" />{" "}
              {liveStatus === "live" ? t("schemes.liveLiveBadge") : "PIB / Govt Feed"}
            </p>
            <h2>{t("schemes.liveSectionTitle")}</h2>
          </div>
        </div>
        {liveUpdates.length > 0 ? (
          <div className="live-feed-grid">
            {liveUpdates.map((item) => (
              <a
                key={item.id}
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="live-feed-card"
              >
                <small>{item.sourceName} · {item.pubDate || ""}</small>
                <strong>{item.title}</strong>
                {item.summary && <p>{item.summary}</p>}
                <span>{t("schemes.openPortal")} <ExternalLink size={12} aria-hidden="true" /></span>
              </a>
            ))}
          </div>
        ) : (
          <p className="helper-text">{t("schemes.liveFallbackNotice")}</p>
        )}
      </section>

      <section className="panel module-card">
        <div className="search-filter-bar">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("schemes.searchPlaceholder")}
              aria-label={t("schemes.searchPlaceholder")}
            />
          </div>
          <div className="chip-row">
            {CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat}
                className={`chip-btn ${category === cat ? "active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {t(`schemes.categories.${cat}`)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="helper-text">{t("common.loading")}</p>
        ) : (
          <div className="schemes-cards-grid">
            {schemes.map((scheme) => {
              const locName = t(`schemes.items.${scheme.id}.name`);
              const locSummary = t(`schemes.items.${scheme.id}.summary`);
              const locEligibility = t(`schemes.items.${scheme.id}.eligibility`);
              const locBenefits = t(`schemes.items.${scheme.id}.benefits`);
              const locApply = t(`schemes.items.${scheme.id}.howToApply`);

              return (
                <article key={scheme.id} className="scheme-detail-card">
                  <div className="scheme-card-head">
                    <span className="scheme-domain-tag">{scheme.sourceDomain}</span>
                    <span className="scheme-verified-tag">
                      <CheckCircle2 size={12} aria-hidden="true" /> {t("schemes.lastVerified")}: {scheme.lastVerified}
                    </span>
                  </div>
                  <h3>{locName.startsWith("schemes.") ? scheme.name : locName}</h3>
                  <p className="scheme-summary">
                    {locSummary.startsWith("schemes.") ? scheme.summary : locSummary}
                  </p>

                  <div className="scheme-meta-list">
                    <div>
                      <strong>{t("schemes.ministry")}:</strong>
                      <span>{scheme.ministry}</span>
                    </div>
                    <div>
                      <strong>{t("schemes.eligibility")}:</strong>
                      <span>{locEligibility.startsWith("schemes.") ? scheme.eligibility : locEligibility}</span>
                    </div>
                    <div>
                      <strong>{t("schemes.benefits")}:</strong>
                      <span>{locBenefits.startsWith("schemes.") ? scheme.benefits : locBenefits}</span>
                    </div>
                    <div>
                      <strong>{t("schemes.documents")}:</strong>
                      <span>{(scheme.documents || []).join(" · ")}</span>
                    </div>
                    <div>
                      <strong>{t("schemes.howToApply")}:</strong>
                      <span>{locApply.startsWith("schemes.") ? scheme.applicationProcess : locApply}</span>
                    </div>
                  </div>

                  <a
                    href={scheme.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-forest touch-btn scheme-portal-btn"
                  >
                    {t("schemes.openPortal")} ({scheme.sourceDomain}) <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
