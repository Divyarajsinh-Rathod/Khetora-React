import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, CalendarRange, CheckCircle2, Sprout, TrendingUp } from "lucide-react";
import { getYieldHistory, getYieldMetrics, getYieldOptions, predictYield } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const SOIL_OPTIONS = ["Loamy", "Alluvial", "Black Cotton", "Clay", "Red Laterite", "Sandy"];
const IRRIGATION_OPTIONS = ["canal_or_borewell", "drip_or_sprinkler", "rainfed"];
const STAGE_OPTIONS = ["initial", "development", "mid", "late"];
const FERT_OPTIONS = ["unspecified", "soil_test_balanced", "standard_npk", "organic_only", "none"];

export default function YieldPredictor() {
  const { t, lang, locale } = useI18n();
  const [options, setOptions] = useState(null);
  const [metricsInfo, setMetricsInfo] = useState(null);
  const [stateName, setStateName] = useState("Gujarat");
  const [districtName, setDistrictName] = useState("ANAND");
  const [crop, setCrop] = useState("Wheat");
  const [season, setSeason] = useState("Rabi");
  const [area, setArea] = useState("2");
  const [areaUnit, setAreaUnit] = useState("acre");
  const [soilType, setSoilType] = useState("Loamy");
  const [irrigationMethod, setIrrigationMethod] = useState("canal_or_borewell");
  const [growthStage, setGrowthStage] = useState("development");
  const [sowingDate, setSowingDate] = useState("");
  const [fertiliserInfo, setFertiliserInfo] = useState("soil_test_balanced");

  const [busy, setBusy] = useState(false);
  const [loadingOpts, setLoadingOpts] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  async function loadYieldSetup() {
    setLoadingOpts(true);
    setOptionsError("");
    let opts = null;
    try {
      opts = await getYieldOptions();
    } catch (err) {
      setOptionsError(err?.message || "OPTIONS_LOAD_FAILED");
    }
    const [metrics, hist] = await Promise.all([
      getYieldMetrics().catch(() => null),
      getYieldHistory().catch(() => [])
    ]);
    if (opts && Array.isArray(opts.states) && opts.states.length) {
      setOptions(opts);
      const initState = opts.states.includes("Gujarat") ? "Gujarat" : opts.states[0];
      setStateName(initState);
      const dists = opts.districts_by_state?.[initState] || [];
      const initDist = dists.includes("ANAND") ? "ANAND" : dists[0] || "";
      setDistrictName(initDist);
      const distCrops = opts.district_crops?.[initState]?.[initDist] || opts.crops || [];
      if (distCrops.length && !distCrops.includes("Wheat")) {
        setCrop(distCrops[0]);
      }
    }
    if (metrics?.yieldMetrics) setMetricsInfo(metrics.yieldMetrics);
    if (Array.isArray(hist)) setHistory(hist);
    setLoadingOpts(false);
  }

  useEffect(() => {
    loadYieldSetup();
  }, []);

  const districts = useMemo(() => {
    if (!options?.districts_by_state) return [];
    return options.districts_by_state[stateName] || [];
  }, [options, stateName]);

  const districtSupportedCrops = useMemo(() => {
    return options?.district_crops?.[stateName]?.[districtName] || [];
  }, [options, stateName, districtName]);

  const allCrops = useMemo(() => options?.crops || ["Rice", "Wheat", "Maize", "Tomato", "Cotton"], [options]);

  const seasonChoices = useMemo(() => {
    return options?.seasons_by_crop?.[crop] || ["Kharif", "Rabi", "Summer", "Whole Year"];
  }, [options, crop]);

  useEffect(() => {
    if (districts.length && !districts.includes(districtName)) {
      setDistrictName(districts[0]);
    }
  }, [districts, districtName]);

  useEffect(() => {
    if (seasonChoices.length && !seasonChoices.includes(season)) {
      setSeason(seasonChoices[0]);
    }
  }, [seasonChoices, season]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!area || Number(area) <= 0) {
      setError("Please enter a valid positive land area.");
      return;
    }
    setBusy(true);
    try {
      const res = await predictYield({
        crop,
        state: stateName,
        district: districtName,
        season,
        area: Number(area),
        area_unit: areaUnit,
        soil_type: soilType,
        irrigation_method: irrigationMethod,
        growth_stage: growthStage,
        sowing_date: sowingDate,
        fertiliser_info: fertiliserInfo,
        language: lang
      });
      setResult(res);
      if (res.supported) {
        getYieldHistory().then(setHistory).catch(() => {});
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const overallTest = metricsInfo?.held_out_test_metrics?.tonnes_per_ha;
  const cropTest = result?.model_evaluation?.crop_specific_test_metrics;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("yield.kicker")}</p>
          <h1>{t("yield.title")}</h1>
          <p>{t("yield.subtitle")}</p>
        </div>
        <div className="weather-source-pill">
          <BarChart3 size={14} aria-hidden="true" /> 226k+ GoI Records · Ridge / RF / HistGB
        </div>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">{t("yield.formTitle")}</p>
              <h2>{t("yield.formTitle")}</h2>
            </div>
          </div>

          {optionsError && (
            <div className="notice-banner warning-box" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <strong>{t("yield.optionsError")}</strong>
                {optionsError !== "OPTIONS_LOAD_FAILED" && <p>{optionsError}</p>}
              </div>
              <button type="button" className="btn btn-outline btn-small" onClick={loadYieldSetup}>
                {t("common.retry")}
              </button>
            </div>
          )}

          {loadingOpts ? (
            <p className="helper-text">{t("common.loading")}</p>
          ) : (
            <form onSubmit={handleSubmit} className="stacked-form">
              <div className="form-two-col">
                <label className="field-label">
                  {t("yield.stateLabel")}
                  <select value={stateName} onChange={(e) => setStateName(e.target.value)}>
                    {(options?.states || ["Gujarat", "Punjab", "Maharashtra", "Karnataka"]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  {t("yield.districtLabel")}
                  <select value={districtName} onChange={(e) => setDistrictName(e.target.value)}>
                    {(districts.length ? districts : [districtName]).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-two-col">
                <label className="field-label">
                  {t("yield.cropLabel")}
                  <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                    {allCrops.map((c) => (
                      <option key={c} value={c}>
                        {c}{districtSupportedCrops.includes(c) ? " ✓" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  {t("yield.seasonLabel")}
                  <select value={season} onChange={(e) => setSeason(e.target.value)}>
                    {seasonChoices.map((s) => (
                      <option key={s} value={s}>{t(`common.seasons.${s}`) || s}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-two-col">
                <label className="field-label">
                  {t("yield.areaLabel")}
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    required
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

              <div className="form-two-col">
                <label className="field-label">
                  {t("yield.soilLabel")}
                  <select value={soilType} onChange={(e) => setSoilType(e.target.value)}>
                    {SOIL_OPTIONS.map((s) => <option key={s} value={s}>{t(`common.soils.${s}`)}</option>)}
                  </select>
                </label>
                <label className="field-label">
                  {t("yield.irrigationLabel")}
                  <select value={irrigationMethod} onChange={(e) => setIrrigationMethod(e.target.value)}>
                    {IRRIGATION_OPTIONS.map((m) => (
                      <option key={m} value={m}>{t(`common.irrigationMethods.${m}`)}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-two-col">
                <label className="field-label">
                  {t("yield.stageLabel")}
                  <select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                    {STAGE_OPTIONS.map((st) => <option key={st} value={st}>{t(`common.stages.${st}`)}</option>)}
                  </select>
                </label>
                <label className="field-label">
                  {t("yield.sowingLabel")}
                  <input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} />
                </label>
              </div>

              <label className="field-label">
                {t("yield.fertiliserLabel")}
                <select value={fertiliserInfo} onChange={(e) => setFertiliserInfo(e.target.value)}>
                  {FERT_OPTIONS.map((f) => <option key={f} value={f}>{t(`yield.fertOptions.${f}`)}</option>)}
                </select>
              </label>

              {error && <p className="error-message" role="alert">{error}</p>}

              <button type="submit" className="btn btn-clay touch-btn full-width-btn" disabled={busy}>
                <TrendingUp size={16} aria-hidden="true" /> {busy ? t("yield.predictingBtn") : t("yield.predictBtn")}
              </button>
            </form>
          )}
        </section>

        <section className="panel module-card" aria-live="polite">
          {!result ? (
            <div className="empty-state">
              <Sprout size={34} aria-hidden="true" />
              <h3>{t("yield.resultTitle")}</h3>
              <p>{t("yield.subtitle")}</p>
            </div>
          ) : !result.supported ? (
            <div className="unsupported-box">
              <div className="notice-banner warning-box">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>{t("yield.unsupportedTitle")}</strong>
                  <p>{t("yield.unsupportedMsg", { crop: result.crop, district: result.district, state: result.state })}</p>
                </div>
              </div>
              <p className="helper-text"><strong>{t("yield.supportedListLabel")}</strong></p>
              <div className="chip-row">
                {(result.supported_crops_in_district?.length ? result.supported_crops_in_district : result.supported_crops_in_state || []).map((c) => (
                  <button type="button" key={c} className="chip-btn" onClick={() => setCrop(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="yield-results-body">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">{result.crop} · {result.district}, {result.state}</p>
                  <h2>{t("yield.resultTitle")}</h2>
                </div>
                <span className="weather-source-pill">{t(`common.seasons.${result.season}`) || result.season}</span>
              </div>

              <div className="diagnosis-summary-grid">
                <div className="summary-stat-box highlight-stat">
                  <span>{t("yield.estTotalProd")}</span>
                  <strong>
                    {result.estimated_production_tonnes.low}–{result.estimated_production_tonnes.high} {t("common.tonnes")}
                  </strong>
                  <small>
                    ({result.estimated_production_quintals.low}–{result.estimated_production_quintals.high} {t("common.quintals")})
                  </small>
                </div>
                <div className="summary-stat-box">
                  <span>{t("yield.yieldPerAcre")}</span>
                  <strong>{result.yield_per_acre_tonnes.low}–{result.yield_per_acre_tonnes.high} t/ac</strong>
                  <small>Mid: {result.yield_per_acre_tonnes.estimate} t/ac</small>
                </div>
                <div className="summary-stat-box">
                  <span>{t("yield.yieldPerHectare")}</span>
                  <strong>{result.yield_per_hectare_tonnes.low}–{result.yield_per_hectare_tonnes.high} t/ha</strong>
                  <small>Mid: {result.yield_per_hectare_tonnes.estimate} t/ha</small>
                </div>
              </div>

              {result.harvest_window && (
                <div className="notice-banner">
                  <CalendarRange size={16} aria-hidden="true" />
                  <div>
                    <strong>{t("yield.harvestWindowTitle")}:</strong>{" "}
                    {result.harvest_window.estimated_start} → {result.harvest_window.estimated_end}{" "}
                    ({result.harvest_window.duration_days_range} {t("common.days")})
                  </div>
                </div>
              )}

              <p className="helper-text">
                {t("yield.supportNote", { count: result.historical_records_count, level: result.support_level })}
              </p>

              <div className="diagnosis-details-grid">
                <div className="detail-block">
                  <h3>{t("yield.factorsTitle")}</h3>
                  <ul>
                    <li>District baseline ({result.district}) &amp; {result.season} season history</li>
                    <li>{t("yield.irrigationLabel")}: {t(`common.irrigationMethods.${result.context_inputs.irrigation_method}`)}</li>
                    <li>{t("yield.soilLabel")}: {t(`common.soils.${result.context_inputs.soil_type}`)}</li>
                    <li>{t("yield.fertiliserLabel")}: {t(`yield.fertOptions.${result.context_inputs.fertiliser_info}`)}</li>
                  </ul>
                </div>
                <div className="detail-block">
                  <h3>{t("yield.risksTitle")}</h3>
                  <ul>
                    <li>Historical records cover 1997–2015 and exclude unseasonal heatwaves, hail or drought this season.</li>
                    <li>Pest outbreaks, seed variety and local drainage strongly move output within or outside the range.</li>
                  </ul>
                </div>
              </div>

              {result.cropGuidance && (
                <div className="detail-block">
                  <h3><CheckCircle2 size={15} aria-hidden="true" /> {t("yield.tipsTitle")}</h3>
                  <ul>
                    <li><strong>{t("knowledge.water")}:</strong> {result.cropGuidance.waterNeed}</li>
                    <li><strong>{t("knowledge.fertiliser")}:</strong> {result.cropGuidance.fertiliserGuidance}</li>
                    <li><strong>{t("knowledge.harvest")}:</strong> {result.cropGuidance.harvestIndicators}</li>
                  </ul>
                </div>
              )}
            </div>
          )}

          {overallTest && (
            <div className="eval-metrics-box">
              <h3>{t("yield.metricsTitle")}</h3>
              <p className="helper-text">{t("yield.metricsNote")}</p>
              <div className="cv-bars-grid">
                <div><span>Model</span><strong>{metricsInfo.selected_model}</strong></div>
                <div><span>Test MAE</span><strong>{overallTest.mae} t/ha</strong></div>
                <div><span>Test RMSE</span><strong>{overallTest.rmse} t/ha</strong></div>
                <div><span>Test R²</span><strong>{overallTest.r2}</strong></div>
                {cropTest && (
                  <>
                    <div><span>{result.crop} MAE</span><strong>{cropTest.mae} t/ha</strong></div>
                    <div><span>{result.crop} R² (n={cropTest.n_test})</span><strong>{cropTest.r2}</strong></div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="panel module-card">
          <h2>{t("yield.historyTitle")}</h2>
          <div className="history-cards-grid">
            {history.slice(0, 6).map((item) => (
              <article key={item.id} className="history-mini-card">
                <div className="history-mini-top">
                  <strong>{item.crop} · {item.district}</strong>
                  <span>{item.yield_per_hectare} t/ha</span>
                </div>
                <p>{item.state} · {item.estimated_production_tonnes} t</p>
                <small>{new Date(item.created_at).toLocaleDateString(locale)}</small>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
