import { useEffect, useState } from "react";
import { ExternalLink, Search, Sprout } from "lucide-react";
import { getCropsCatalog } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const PLANT_CATEGORIES = [
  "all",
  "cereals_pulses",
  "oilseeds_cash",
  "vegetables",
  "fruits",
  "flowers",
  "plantation_medicinal"
];

export default function KnowledgeCentre() {
  const { t } = useI18n();
  const [crops, setCrops] = useState([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getCropsCatalog({ category, search })
      .then((res) => {
        if (active) setCrops(res.crops || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [category, search]);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("knowledge.kicker")}</p>
          <h1>{t("knowledge.title")}</h1>
          <p>{t("knowledge.subtitle")}</p>
        </div>
      </section>

      <section className="panel module-card">
        <div className="search-filter-bar">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("knowledge.searchPlaceholder")}
              aria-label={t("knowledge.searchPlaceholder")}
            />
          </div>
          <div className="chip-row">
            {PLANT_CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat}
                className={`chip-btn ${category === cat ? "active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {t(`knowledge.categories.${cat}`)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="helper-text">{t("common.loading")}</p>
        ) : (
          <div className="knowledge-cards-grid">
            {crops.map((crop) => (
              <article key={crop.id} className="knowledge-card">
                <div className="knowledge-card-head">
                  <div>
                    <span className="scheme-domain-tag">{t(`knowledge.categories.${crop.category}`)}</span>
                    <h3>{crop.name}</h3>
                    <small className="botanical-name">{crop.botanicalName}</small>
                  </div>
                  <span className="mini-icon"><Sprout size={16} /></span>
                </div>

                <div className="knowledge-specs">
                  <div><strong>{t("knowledge.seasons")}:</strong> <span>{crop.seasons.join(", ")}</span></div>
                  <div><strong>{t("knowledge.duration")}:</strong> <span>{crop.durationDays} {t("common.days")}</span></div>
                  <div><strong>{t("knowledge.soils")}:</strong> <span>{crop.suitableSoils.join(", ")}</span></div>
                  <div><strong>{t("knowledge.temp")}:</strong> <span>{crop.optimalTempC}°C</span></div>
                  <div><strong>{t("knowledge.ph")}:</strong> <span>{crop.phRange}</span></div>
                  <div><strong>{t("knowledge.water")}:</strong> <span>{crop.waterNeed}</span></div>
                  <div><strong>{t("knowledge.fertiliser")}:</strong> <span>{crop.fertiliserGuidance}</span></div>
                  <div><strong>{t("knowledge.diseases")}:</strong> <span>{crop.commonDiseases.join(", ")}</span></div>
                  <div><strong>{t("knowledge.pests")}:</strong> <span>{crop.commonPests.join(", ")}</span></div>
                  <div><strong>{t("knowledge.harvest")}:</strong> <span>{crop.harvestIndicators}</span></div>
                </div>

                {crop.source && (
                  <a
                    href={crop.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="knowledge-source-link"
                  >
                    {t("knowledge.source")}: {crop.source.name} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
