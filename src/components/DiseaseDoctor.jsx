import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FlaskConical,
  ImagePlus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload
} from "lucide-react";
import { analyzePlantDisease, deleteDiseaseRecord, getCropsCatalog, getDiseaseHistory } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const FALLBACK_CROPS = [
  { name: "Tomato", category: "vegetables" },
  { name: "Potato", category: "vegetables" },
  { name: "Onion", category: "vegetables" },
  { name: "Brinjal", category: "vegetables" },
  { name: "Chilli", category: "vegetables" },
  { name: "Okra", category: "vegetables" },
  { name: "Wheat", category: "cereals_pulses" },
  { name: "Rice", category: "cereals_pulses" },
  { name: "Maize", category: "cereals_pulses" },
  { name: "Cotton", category: "cereals_pulses" },
  { name: "Groundnut", category: "cereals_pulses" },
  { name: "Soybean", category: "cereals_pulses" },
  { name: "Mustard", category: "cereals_pulses" },
  { name: "Sugarcane", category: "cereals_pulses" },
  { name: "Mango", category: "fruits" },
  { name: "Banana", category: "fruits" },
  { name: "Papaya", category: "fruits" },
  { name: "Guava", category: "fruits" },
  { name: "Pomegranate", category: "fruits" },
  { name: "Citrus", category: "fruits" },
  { name: "Rose", category: "flowers" },
  { name: "Marigold", category: "flowers" },
  { name: "Jasmine", category: "flowers" },
  { name: "Coconut", category: "plantation_medicinal" },
  { name: "Turmeric", category: "plantation_medicinal" },
  { name: "Ginger", category: "plantation_medicinal" },
  { name: "Tulsi", category: "plantation_medicinal" },
  { name: "Aloe Vera", category: "plantation_medicinal" }
];

const PART_CHOICES = ["leaves", "stem", "fruit", "flower", "roots"];

export default function DiseaseDoctor() {
  const { t, lang, locale } = useI18n();
  const [cropsCatalog, setCropsCatalog] = useState(FALLBACK_CROPS);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCrop, setSelectedCrop] = useState("");
  const [customCrop, setCustomCrop] = useState("");
  const [plantPart, setPlantPart] = useState("leaves");
  const [cropValidationWarn, setCropValidationWarn] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragging, setDragging] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const uploadInputRef = useRef(null);
  const nativeCamInputRef = useRef(null);
  const cropSelectRef = useRef(null);

  useEffect(() => {
    loadHistory();
    getCropsCatalog()
      .then((data) => {
        if (Array.isArray(data?.crops) && data.crops.length) {
          setCropsCatalog(data.crops);
        }
      })
      .catch(() => {});
    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function loadHistory() {
    try {
      const items = await getDiseaseHistory();
      setHistory(items);
    } catch {
      // Ignore if backend offline
    }
  }

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  function handleFilePicked(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be 8 MB or smaller.");
      return;
    }
    stopCameraStream();
    setError("");
    setCameraError("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setReport(null);
  }

  async function startCamera() {
    setCameraError("");
    setError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(t("doctor.cameraDeniedNotice"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(t("doctor.cameraDeniedNotice"));
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `khetora-leaf-${Date.now()}.jpg`, { type: "image/jpeg" });
        handleFilePicked(file);
      },
      "image/jpeg",
      0.9
    );
  }

  function clearPhoto() {
    stopCameraStream();
    setSelectedFile(null);
    setPreviewUrl("");
    setReport(null);
    setError("");
  }

  const effectiveCrop = selectedCrop === "__other__" ? customCrop.trim() : selectedCrop;

  const visibleCrops = cropsCatalog.filter((c) => {
    if (selectedCategory === "all") return true;
    return c.category === selectedCategory;
  });

  async function runAnalysis() {
    if (!selectedFile) return;
    if (!effectiveCrop) {
      setCropValidationWarn(true);
      setError(t("doctor.selectCropRequired"));
      cropSelectRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      cropSelectRef.current?.focus();
      return;
    }
    setCropValidationWarn(false);
    setBusy(true);
    setError("");
    try {
      const res = await analyzePlantDisease(selectedFile, effectiveCrop, lang, plantPart);
      setReport(res);
      loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteHistory(id) {
    try {
      await deleteDiseaseRecord(id);
      loadHistory();
    } catch {
      // ignore
    }
  }

  const cv = report?.cvMetrics;
  const severity = report?.severity || "uncertain";

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("doctor.kicker")}</p>
          <h1>{t("doctor.title")}</h1>
          <p>{t("doctor.subtitle")}</p>
        </div>
      </section>

      <section className="panel module-card">
        <div className={`doctor-step-card ${cropValidationWarn && !effectiveCrop ? "needs-attention" : ""}`}>
          <div className="doctor-step-head">
            <h3>1. {t("doctor.cropHintLabel")}</h3>
            <span className="doctor-required-badge">{t("doctor.requiredBadge")}</span>
          </div>

          <div className="doctor-crop-controls">
            <label className="field-label">
              {t("doctor.plantCategoryLabel")}
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedCrop("");
                  setCropValidationWarn(false);
                }}
              >
                <option value="all">{t("common.all")}</option>
                <option value="vegetables">{t("knowledge.categories.vegetables")}</option>
                <option value="cereals_pulses">{t("knowledge.categories.cereals_pulses")}</option>
                <option value="fruits">{t("knowledge.categories.fruits")}</option>
                <option value="flowers">{t("knowledge.categories.flowers")}</option>
                <option value="plantation_medicinal">{t("knowledge.categories.plantation_medicinal")}</option>
              </select>
            </label>

            <label className="field-label">
              {t("doctor.cropSelectLabel")}
              <select
                ref={cropSelectRef}
                value={selectedCrop}
                onChange={(e) => {
                  setSelectedCrop(e.target.value);
                  setCropValidationWarn(false);
                  setError("");
                }}
                aria-required="true"
              >
                <option value="">— {t("doctor.cropSelectPlaceholder")} —</option>
                {visibleCrops.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.localizedNames?.[lang] || c.name}
                  </option>
                ))}
                <option value="__other__">{t("doctor.otherCropOption")}</option>
              </select>
            </label>
          </div>

          {selectedCrop === "__other__" && (
            <label className="field-label" style={{ marginTop: "10px" }}>
              {t("doctor.customCropLabel")}
              <input
                value={customCrop}
                onChange={(e) => {
                  setCustomCrop(e.target.value);
                  setCropValidationWarn(false);
                  setError("");
                }}
                placeholder={t("doctor.cropHintPlaceholder")}
                maxLength={80}
              />
            </label>
          )}

          <div className="doctor-part-row">
            <span className="helper-text"><strong>{t("doctor.plantPartLabel")}</strong></span>
            <div className="chip-row" style={{ marginBottom: 0 }}>
              {PART_CHOICES.map((part) => (
                <button
                  key={part}
                  type="button"
                  className={`chip-btn ${plantPart === part ? "active" : ""}`}
                  onClick={() => setPlantPart(part)}
                >
                  {t(`doctor.parts.${part}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="doctor-capture-grid">
          {/* Option A: Upload Image */}
          <div className="capture-option-box">
            <h3><Upload size={16} aria-hidden="true" /> {t("doctor.optionUpload")}</h3>
            <label
              className={`drop-zone ${dragging ? "dragging" : ""}`}
              onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
              onDrop={(e) => { e.preventDefault(); setDragging(false); handleFilePicked(e.dataTransfer.files[0]); }}
            >
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={(e) => handleFilePicked(e.target.files[0])}
              />
              <span className="drop-icon"><ImagePlus size={18} /></span>
              <strong>{t("doctor.optionUpload")}</strong>
              <span>{t("doctor.dropHint")}</span>
            </label>
          </div>

          {/* Option B: Direct Camera Capture */}
          <div className="capture-option-box">
            <h3><Camera size={16} aria-hidden="true" /> {t("doctor.optionCamera")}</h3>
            <div className="camera-controls-panel">
              <p className="helper-text">{t("doctor.cameraTips")}</p>
              <div className="button-row">
                {!cameraActive ? (
                  <button type="button" className="btn btn-forest touch-btn" onClick={startCamera}>
                    <Camera size={16} aria-hidden="true" /> {t("doctor.openCameraBtn")}
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-clay touch-btn" onClick={capturePhoto}>
                      <Camera size={16} aria-hidden="true" /> {t("doctor.captureBtn")}
                    </button>
                    <button type="button" className="btn btn-light touch-btn" onClick={stopCameraStream}>
                      {t("common.close")}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="btn btn-outline touch-btn"
                  onClick={() => nativeCamInputRef.current?.click()}
                >
                  <Camera size={16} aria-hidden="true" /> {t("doctor.nativeCameraBtn")}
                </button>
                <input
                  ref={nativeCamInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFilePicked(e.target.files[0])}
                />
              </div>

              {cameraError && (
                <p className="status-message warning-box" role="alert">
                  <AlertTriangle size={14} aria-hidden="true" /> {cameraError}
                </p>
              )}
            </div>
          </div>
        </div>

        {cameraActive && (
          <div className="camera-viewfinder-wrap">
            <video ref={videoRef} autoPlay playsInline muted className="camera-viewfinder" />
            <div className="camera-overlay-actions">
              <button type="button" className="btn btn-clay touch-btn" onClick={capturePhoto}>
                <Camera size={18} aria-hidden="true" /> {t("doctor.captureBtn")}
              </button>
            </div>
          </div>
        )}

        {previewUrl && (
          <div className="doctor-preview-card">
            <img src={previewUrl} alt="Plant preview" className="doctor-preview-img" />
            <div className="doctor-preview-actions">
              <div className="button-row">
                <button type="button" className="btn btn-clay touch-btn" disabled={busy} onClick={runAnalysis}>
                  <Sparkles size={16} aria-hidden="true" /> {busy ? t("doctor.analyzingBtn") : t("doctor.analyzeBtn")}
                </button>
                <button type="button" className="btn btn-light touch-btn" onClick={startCamera}>
                  <RefreshCw size={15} aria-hidden="true" /> {t("doctor.retakeBtn")}
                </button>
                <button type="button" className="btn btn-outline touch-btn" onClick={clearPhoto}>
                  <Trash2 size={15} aria-hidden="true" /> {t("doctor.removeBtn")}
                </button>
              </div>
              {selectedFile && (
                <p className="helper-text">
                  {selectedFile.name} · {(selectedFile.size / 1024).toFixed(0)} KB
                </p>
              )}
            </div>
          </div>
        )}

        {error && <p className="error-message" role="alert">{error}</p>}
      </section>

      {report && (
        <section className="panel module-card diagnosis-results-panel" aria-live="polite">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">{t("doctor.resultsTitle")}</p>
              <h2>{report.conditionName || t(`doctor.patterns.${report.visualPatternCode}`) || t("doctor.resultsTitle")}</h2>
            </div>
            <span className={`severity-pill severity-${severity}`}>
              {t(`doctor.severities.${severity}`)}
            </span>
          </div>

          <div className="mode-banner">
            <FlaskConical size={15} aria-hidden="true" />
            <span>
              {report.mode === "ai_vision_plus_opencv"
                ? t("doctor.modeVision")
                : report.mode === "trained_mobilenetv2_onnx"
                  ? t("doctor.modeOnnx")
                  : t("doctor.modePrototype")}
            </span>
          </div>

          {report.limitations && !report.isInconclusive && (
            <p className="helper-text" style={{ marginBottom: "10px" }}>{report.limitations}</p>
          )}

          {report.isInconclusive && (cv?.quality_issues?.length > 0 || report.visualPatternCode === "UNCLEAR_PHOTO") && (
            <div className="notice-banner danger-box">
              <ShieldAlert size={16} aria-hidden="true" />
              <span>{t("doctor.unclearWarning")}</span>
            </div>
          )}

          <div className="diagnosis-summary-grid">
            <div className="summary-stat-box">
              <span>{t("doctor.identifiedPlant")}</span>
              <strong>{report.identifiedPlant || "—"}</strong>
            </div>
            <div className="summary-stat-box">
              <span>{t("doctor.possibleCondition")}</span>
              <strong>{report.conditionName || t(`doctor.patterns.${report.visualPatternCode}`)}</strong>
            </div>
            <div className="summary-stat-box">
              <span>{t("doctor.confidenceScore")}</span>
              <strong>{report.confidence != null ? `${Math.round(report.confidence * 100)}%` : t("doctor.modePrototype")}</strong>
            </div>
            <div className="summary-stat-box">
              <span>{t("doctor.severityLabel")}</span>
              <strong>{t(`doctor.severities.${severity}`)}</strong>
            </div>
          </div>

          {cv && (
            <div className="cv-telemetry-box">
              <h3>{t("doctor.cvMetricsTitle")}</h3>
              <div className="cv-bars-grid">
                <div><span>{t("doctor.cvFoliage")}</span><strong>{cv.foliage_coverage_pct}%</strong></div>
                <div><span>{t("doctor.cvGreen")}</span><strong>{cv.healthy_green_pct}%</strong></div>
                <div><span>{t("doctor.cvChlorosis")}</span><strong>{cv.chlorosis_yellowing_pct}%</strong></div>
                <div><span>{t("doctor.cvNecrosis")}</span><strong>{cv.necrosis_browning_pct}%</strong></div>
                <div><span>{t("doctor.cvPowdery")}</span><strong>{cv.pale_powdery_pct}%</strong></div>
                <div><span>{t("doctor.cvRust")}</span><strong>{cv.rust_orange_pct}%</strong></div>
                <div><span>{t("doctor.cvSpots")}</span><strong>{cv.detected_lesion_regions}</strong></div>
                <div><span>{t("doctor.cvSharpness")}</span><strong>{cv.sharpness_laplacian}</strong></div>
              </div>
            </div>
          )}

          <div className="diagnosis-details-grid">
            {Array.isArray(report.visibleSymptoms) && report.visibleSymptoms.length > 0 && (
              <div className="detail-block">
                <h3>{t("doctor.symptomsTitle")}</h3>
                <ul>{report.visibleSymptoms.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
            {Array.isArray(report.possibleCauses) && report.possibleCauses.length > 0 && (
              <div className="detail-block">
                <h3>{t("doctor.causesTitle")}</h3>
                <ul>{report.possibleCauses.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
            {Array.isArray(report.recommendedTreatment) && report.recommendedTreatment.length > 0 && (
              <div className="detail-block">
                <h3><CheckCircle2 size={15} aria-hidden="true" /> {t("doctor.treatmentTitle")}</h3>
                <ul>{report.recommendedTreatment.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
            {Array.isArray(report.preventiveMeasures) && report.preventiveMeasures.length > 0 && (
              <div className="detail-block">
                <h3>{t("doctor.preventionTitle")}</h3>
                <ul>{report.preventiveMeasures.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
            {Array.isArray(report.organicOptions) && report.organicOptions.length > 0 && (
              <div className="detail-block">
                <h3>{t("doctor.organicTitle")}</h3>
                <ul>{report.organicOptions.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
            {Array.isArray(report.chemicalOptions) && report.chemicalOptions.length > 0 && (
              <div className="detail-block">
                <h3>{t("doctor.chemicalTitle")}</h3>
                <ul>{report.chemicalOptions.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
              </div>
            )}
          </div>

          <div className="safety-expert-grid">
            <div className="notice-banner">
              <ShieldAlert size={16} aria-hidden="true" />
              <div>
                <strong>{t("doctor.safetyTitle")}:</strong>{" "}
                {report.pesticideSafetyPrecautions || t("doctor.defaultSafety")}
              </div>
            </div>
            <div className="notice-banner">
              <AlertTriangle size={16} aria-hidden="true" />
              <div>
                <strong>{t("doctor.expertTitle")}:</strong>{" "}
                {report.whenToConsultExpert || t("doctor.defaultExpert")}
              </div>
            </div>
          </div>

          {Array.isArray(report.sources) && report.sources.length > 0 && (
            <p className="helper-text">
              <strong>{t("doctor.sourcesTitle")}:</strong> {report.sources.join(" · ")}
            </p>
          )}
        </section>
      )}

      <section className="panel module-card">
        <div className="panel-heading">
          <div>
            <h2>{t("doctor.historyTitle")}</h2>
          </div>
        </div>
        {history.length === 0 ? (
          <p className="empty-copy">{t("doctor.noHistory")}</p>
        ) : (
          <div className="history-cards-grid">
            {history.slice(0, 6).map((item) => (
              <article key={item.id} className="history-mini-card">
                <div className="history-mini-top">
                  <strong>{item.identified_plant || item.crop_hint || "Plant"}</strong>
                  <span className={`severity-pill severity-${item.severity || "uncertain"}`}>
                    {t(`doctor.severities.${item.severity || "uncertain"}`)}
                  </span>
                </div>
                <p>{item.condition_name}</p>
                <div className="history-mini-foot">
                  <small>{new Date(item.created_at).toLocaleDateString(locale)}</small>
                  <button type="button" className="text-link-danger" onClick={() => handleDeleteHistory(item.id)}>
                    {t("common.delete")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
