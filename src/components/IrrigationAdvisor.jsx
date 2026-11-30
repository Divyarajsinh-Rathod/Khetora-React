import { useEffect, useState } from "react";
import { CloudRain, Cpu, Droplets, MapPin, Navigation, Satellite, Search, ShieldCheck } from "lucide-react";
import { getCropsCatalog, getIrrigationHistory, predictIrrigation, searchPlaces } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const SOIL_OPTIONS = ["Loamy", "Sandy", "Clay", "Black Cotton", "Red Laterite", "Alluvial"];
const STAGE_OPTIONS = ["initial", "development", "mid", "late"];

export default function IrrigationAdvisor() {
  const { t, locale } = useI18n();
  const [crops, setCrops] = useState([
    "Tomato", "Rice", "Wheat", "Chilli", "Maize", "Cotton", "Groundnut", "Onion", "Potato", "Rose", "Mango", "Banana"
  ]);
  const [crop, setCrop] = useState("Tomato");
  const [soilType, setSoilType] = useState("Loamy");
  const [growthStage, setGrowthStage] = useState("mid");
  const [area, setArea] = useState("");
  const [areaUnit, setAreaUnit] = useState("acre");

  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem("khetoraWeatherPlace");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    getCropsCatalog()
      .then((res) => {
        if (Array.isArray(res.crops) && res.crops.length) {
          setCrops(res.crops.map((c) => c.name));
        }
      })
      .catch(() => {});
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      setHistory(await getIrrigationHistory());
    } catch {
      // ignore
    }
  }

  async function handleSearchLocation(e) {
    e.preventDefault();
    if (query.trim().length < 2) {
      setError(t("weather.enterTwoLetters"));
      return;
    }
    setSearching(true);
    setError("");
    try {
      const matches = await searchPlaces(query.trim());
      setPlaces(matches);
      if (!matches.length) setError(t("weather.noMatches"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  function detectLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError(t("common.locationNotSupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLoc = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          name: t("common.selectedLocation")
        };
        setLocation(nextLoc);
        localStorage.setItem("khetoraWeatherPlace", JSON.stringify(nextLoc));
        setPlaces([]);
      },
      (geoErr) => {
        setError(geoErr.code === 1 ? t("common.locationDenied") : t("common.locationUnavailable"));
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!location || !Number.isFinite(Number(location.latitude))) {
      setError(t("irrigation.needLocationError"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await predictIrrigation({
        crop,
        soil_type: soilType,
        growth_stage: growthStage,
        latitude: location.latitude,
        longitude: location.longitude,
        location_name: location.name,
        area: area ? Number(area) : null,
        area_unit: areaUnit
      });
      setResult(res);
      loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const priorityCode = result?.priority_code || "LOW_MONITOR";
  const pInfo = t(`irrigation.priorities.${priorityCode}`);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("irrigation.kicker")}</p>
          <h1>{t("irrigation.title")}</h1>
          <p>{t("irrigation.subtitle")}</p>
        </div>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">{t("irrigation.formTitle")}</p>
              <h2>{t("irrigation.formTitle")}</h2>
            </div>
          </div>

          <div className="location-picker-box">
            <label className="field-label">{t("irrigation.locationLabel")}</label>
            {location && (
              <div className="selected-loc-pill">
                <MapPin size={14} aria-hidden="true" />
                <span>{location.name} ({Number(location.latitude).toFixed(2)}, {Number(location.longitude).toFixed(2)})</span>
              </div>
            )}
            <form className="city-search" onSubmit={handleSearchLocation}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("irrigation.searchLocPlaceholder")}
              />
              <button className="btn btn-forest touch-btn" type="submit" disabled={searching}>
                <Search size={15} aria-hidden="true" /> {searching ? t("common.searching") : t("common.search")}
              </button>
              <button className="btn btn-outline touch-btn" type="button" onClick={detectLocation}>
                <Navigation size={15} aria-hidden="true" /> {t("common.detectLocation")}
              </button>
            </form>
            {places.length > 0 && (
              <div className="place-results">
                {places.map((pl) => {
                  const label = [pl.name, pl.admin1, pl.country].filter(Boolean).join(", ");
                  return (
                    <button
                      type="button"
                      key={pl.id}
                      className="place-result"
                      onClick={() => {
                        const chosen = { latitude: pl.latitude, longitude: pl.longitude, name: label };
                        setLocation(chosen);
                        localStorage.setItem("khetoraWeatherPlace", JSON.stringify(chosen));
                        setPlaces([]);
                      }}
                    >
                      <strong>{pl.name}</strong>
                      <span>{[pl.admin1, pl.country].filter(Boolean).join(", ")}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="stacked-form">
            <label className="field-label">
              {t("irrigation.cropLabel")}
              <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                {crops.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>

            <div className="form-two-col">
              <label className="field-label">
                {t("irrigation.soilLabel")}
                <select value={soilType} onChange={(e) => setSoilType(e.target.value)}>
                  {SOIL_OPTIONS.map((s) => (
                    <option key={s} value={s}>{t(`common.soils.${s}`)}</option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                {t("irrigation.stageLabel")}
                <select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                  {STAGE_OPTIONS.map((st) => (
                    <option key={st} value={st}>{t(`common.stages.${st}`)}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-two-col">
              <label className="field-label">
                {t("irrigation.areaLabel")}
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. 2.5"
                />
              </label>
              <label className="field-label">
                {t("yield.unitLabel")}
                <select value={areaUnit} onChange={(e) => setAreaUnit(e.target.value)}>
                  <option value="acre">{t("common.acres")}</option>
                  <option value="hectare">{t("common.hectares")}</option>
                </select>
              </label>
            </div>

            {error && <p className="error-message" role="alert">{error}</p>}

            <button className="btn btn-clay touch-btn full-width-btn" type="submit" disabled={busy}>
              <Droplets size={16} aria-hidden="true" /> {busy ? t("irrigation.calculatingBtn") : t("irrigation.submitBtn")}
            </button>
          </form>
        </section>

        <section className="panel module-card" aria-live="polite">
          {!result ? (
            <div className="empty-state">
              <Droplets size={34} aria-hidden="true" />
              <h3>{t("irrigation.resultTitle")}</h3>
              <p>{t("irrigation.subtitle")}</p>
            </div>
          ) : (
            <div className="irrigation-results-body">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">{result.location?.name}</p>
                  <h2>{t("irrigation.resultTitle")}</h2>
                </div>
                <span className={`priority-pill priority-${priorityCode}`}>
                  {pInfo?.badge || priorityCode}
                </span>
              </div>

              <div className="diagnosis-summary-grid">
                <div className="summary-stat-box">
                  <span>{t("irrigation.estMoisture")}</span>
                  <strong>{result.estimated_soil_moisture_pct}%</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{t("irrigation.stressRisk")}</span>
                  <strong>{t(`doctor.severities.${result.water_stress_risk}`) || result.water_stress_risk}</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{t("irrigation.expectedRain")}</span>
                  <strong>{result.weatherContext?.next48hRainfallMm ?? 0} mm ({result.weatherContext?.next48hRainProbMaxPct ?? 0}%)</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{t("irrigation.pastRain")}</span>
                  <strong>{result.weatherContext?.past7dRainfallMm ?? 0} mm</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{t("irrigation.cropEt")}</span>
                  <strong>{result.crop_evapotranspiration_mm_day} mm/d</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{t("doctor.confidenceScore")}</span>
                  <strong>{Math.round((result.confidence || 0) * 100)}%</strong>
                </div>
              </div>

              <div className="notice-banner">
                <ShieldCheck size={17} aria-hidden="true" />
                <div>
                  <strong>{t("irrigation.nextActionTitle")}:</strong> {pInfo?.action}
                </div>
              </div>

              {!result.has_sufficient_field_info && (
                <p className="helper-text">{t("irrigation.missingAreaNote")}</p>
              )}

              <div className="source-transparency-box">
                <h3>{t("irrigation.sourceSplitTitle")}</h3>
                <div className="source-row">
                  <span><Cpu size={14} aria-hidden="true" /> {t("irrigation.physicalSensorLabel")}</span>
                  <strong className="muted-tag">{t("irrigation.physicalSensorValue")}</strong>
                </div>
                <div className="source-row">
                  <span><CloudRain size={14} aria-hidden="true" /> {t("irrigation.openMeteoLabel")}</span>
                  <strong>{result.measurements_vs_estimates?.open_meteo_modelled_moisture_pct}%</strong>
                </div>
                <div className="source-row">
                  <span><Satellite size={14} aria-hidden="true" /> {t("irrigation.nasaPowerLabel")}</span>
                  <strong>
                    {result.dataSources?.satelliteSoilWetness?.available
                      ? `Top ${result.dataSources.satelliteSoilWetness.surfaceWetness0to5cmPct}% · Root ${result.dataSources.satelliteSoilWetness.rootZoneWetness10to100cmPct ?? "—"}% (${result.dataSources.satelliteSoilWetness.latestDate})`
                      : "Unavailable"}
                  </strong>
                </div>
                {result.dataSources?.smapMetadata && (
                  <div className="source-row">
                    <span><Satellite size={14} aria-hidden="true" /> {t("irrigation.smapLabel")}</span>
                    <strong>{result.dataSources.smapMetadata.updated?.slice(0, 10) || "CMR Active"}</strong>
                  </div>
                )}
                <div className="source-row">
                  <span><Cpu size={14} aria-hidden="true" /> {t("irrigation.mlModelLabel")}</span>
                  <strong>
                    {result.model_info?.algorithm} (Test acc: {Math.round((result.model_info?.held_out_accuracy || 0) * 100)}%)
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="panel module-card">
        <h2>{t("irrigation.historyTitle")}</h2>
        {history.length === 0 ? (
          <p className="empty-copy">{t("irrigation.noHistory")}</p>
        ) : (
          <div className="history-cards-grid">
            {history.slice(0, 6).map((item) => (
              <article key={item.id} className="history-mini-card">
                <div className="history-mini-top">
                  <strong>{item.crop} · {t(`common.soils.${item.soil_type}`) || item.soil_type}</strong>
                  <span className={`priority-pill priority-${item.priority_code}`}>
                    {t(`irrigation.priorities.${item.priority_code}.badge`)}
                  </span>
                </div>
                <p>{item.location_name} · {item.estimated_moisture}%</p>
                <small>{new Date(item.created_at).toLocaleDateString(locale)}</small>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
