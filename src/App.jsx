import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  AlertTriangle, Bell, BookOpen, CalendarDays, Camera, ChevronDown, ClipboardList,
  CloudSun, Droplets, Globe, Home, Landmark, MessageSquareText,
  Moon, Sprout, Sun, TrendingUp, Wallet, Wrench
} from "lucide-react";
import FarmMediaShowcase from "./components/FarmMediaShowcase.jsx";
import SchemeTicker from "./components/SchemeTicker.jsx";
import MobileBottomNav from "./components/MobileBottomNav.jsx";
import RecordForm from "./components/RecordForm.jsx";
import RecordCard from "./components/RecordCard.jsx";
import { addRecord, deleteRecord, getHealth, getNotifications, getRecord, getRecords, updateRecord } from "./api.js";
import { useI18n } from "./i18n/LanguageContext.jsx";

const Weather = lazy(() => import("./components/Weather.jsx"));
const FieldTools = lazy(() => import("./components/FieldTools.jsx"));
const DiseaseDoctor = lazy(() => import("./components/DiseaseDoctor.jsx"));
const IrrigationAdvisor = lazy(() => import("./components/IrrigationAdvisor.jsx"));
const YieldPredictor = lazy(() => import("./components/YieldPredictor.jsx"));
const AiAssistant = lazy(() => import("./components/AiAssistant.jsx"));
const SchemesPage = lazy(() => import("./components/SchemesPage.jsx"));
const KnowledgeCentre = lazy(() => import("./components/KnowledgeCentre.jsx"));
const FarmDashboard = lazy(() => import("./components/FarmDashboard.jsx"));
const FarmCalendar = lazy(() => import("./components/FarmCalendar.jsx"));
const ExpenseTracker = lazy(() => import("./components/ExpenseTracker.jsx"));
const NotificationsCenter = lazy(() => import("./components/NotificationsCenter.jsx"));

const VALID_PAGES = new Set([
  "overview", "doctor", "irrigation", "yield", "assistant", "weather",
  "dashboard", "records", "knowledge", "schemes", "calendar", "expenses", "notifications", "tools"
]);
const HUB_PAGES = new Set(["dashboard", "records", "knowledge", "schemes", "calendar", "expenses", "notifications", "tools"]);
const BASE_FILTER_CROPS = [
  "Tomato", "Rice", "Chilli", "Wheat", "Maize", "Cotton", "Groundnut", "Potato", "Onion", "Sugarcane", "Soybean"
];

function getInitialPage() {
  const hash = window.location.hash.replace(/^#\/?/, "").trim();
  return VALID_PAGES.has(hash) ? hash : "overview";
}

function App() {
  const { t, lang, setLang, languages } = useI18n();
  const [page, setPage] = useState(getInitialPage);
  const [theme, setTheme] = useState(() => localStorage.getItem("khetoraTheme") || "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [connection, setConnection] = useState(navigator.onLine);
  const [backendStatus, setBackendStatus] = useState({ state: "checking", version: "" });
  const [recordCount, setRecordCount] = useState(0);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const hubRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("khetoraTheme", theme);
  }, [theme]);

  useEffect(() => {
    const online = () => setConnection(true);
    const offline = () => setConnection(false);
    const onHash = () => setPage(getInitialPage());
    const onClickOutside = (e) => {
      if (hubRef.current && !hubRef.current.contains(e.target)) setHubOpen(false);
    };
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("hashchange", onHash);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  async function refreshCounts() {
    try {
      const [records, notifs] = await Promise.all([
        getRecords().catch(() => []),
        getNotifications().catch(() => ({ unreadCount: 0 }))
      ]);
      setRecordCount(Array.isArray(records) ? records.length : 0);
      setUnreadAlerts(notifs?.unreadCount || 0);
    } catch {
      // ignore if backend down
    }
  }

  async function checkBackendHealth() {
    try {
      const health = await getHealth();
      if (health?.version !== "4.0.0") {
        setBackendStatus({ state: "stale", version: health?.version || "pre-v4" });
      } else {
        setBackendStatus({ state: "ok", version: health.version });
      }
    } catch {
      setBackendStatus({ state: "offline", version: "" });
    }
  }

  useEffect(() => {
    refreshCounts();
    checkBackendHealth();
  }, []);

  function navigate(next) {
    if (!VALID_PAGES.has(next)) return;
    setPage(next);
    setMenuOpen(false);
    setHubOpen(false);
    if (window.location.hash !== `#${next}`) {
      window.history.pushState(null, "", `#${next}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const primaryNav = [
    { id: "overview", label: t("nav.overview"), icon: Home },
    { id: "doctor", label: t("nav.doctor"), icon: Camera },
    { id: "irrigation", label: t("nav.irrigation"), icon: Droplets },
    { id: "yield", label: t("nav.yield"), icon: TrendingUp },
    { id: "assistant", label: t("nav.assistant"), icon: MessageSquareText },
    { id: "weather", label: t("nav.weather"), icon: CloudSun }
  ];

  const hubNav = [
    { id: "dashboard", label: t("nav.dashboard"), icon: Sprout },
    { id: "records", label: t("nav.records"), icon: ClipboardList },
    { id: "knowledge", label: t("nav.knowledge"), icon: BookOpen },
    { id: "schemes", label: t("nav.schemes"), icon: Landmark },
    { id: "calendar", label: t("nav.calendar"), icon: CalendarDays },
    { id: "expenses", label: t("nav.expenses"), icon: Wallet },
    { id: "notifications", label: t("nav.notifications"), icon: Bell, badge: unreadAlerts },
    { id: "tools", label: t("nav.tools"), icon: Wrench }
  ];

  return (
    <div className="app-shell">
      <header className="site-header">
        <SchemeTicker onOpenSchemes={() => navigate("schemes")} />
        <div className="header-inner">
          <button className="brand" onClick={() => navigate("overview")} aria-label={t("common.appName")}>
            <span className="brand-mark">K</span>
            <span className="brand-copy">
              <strong>{t("common.appName")}</strong>
              <small>{t("common.tagline")}</small>
            </span>
          </button>

          <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`} aria-label="Main navigation">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-link ${page === item.id ? "active" : ""}`}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="hub-dropdown-wrap" ref={hubRef}>
              <button
                type="button"
                className={`nav-link ${HUB_PAGES.has(page) ? "active" : ""}`}
                onClick={() => setHubOpen((v) => !v)}
                aria-expanded={hubOpen}
              >
                <Sprout size={15} aria-hidden="true" />
                <span>{t("nav.farmHub")}</span>
                {unreadAlerts > 0 && <span className="nav-alert-dot" />}
                <ChevronDown size={13} aria-hidden="true" />
              </button>
              <div className={`hub-dropdown-menu ${hubOpen ? "is-open" : ""}`}>
                {hubNav.map((sub) => {
                  const Icon = sub.icon;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      className={`hub-sub-link ${page === sub.id ? "active" : ""}`}
                      onClick={() => navigate(sub.id)}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{sub.label}</span>
                      {sub.badge > 0 && <span className="notif-count-badge">{sub.badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          <div className="header-actions">
            <label className="lang-select-wrap" aria-label={t("common.languageLabel")}>
              <Globe size={14} aria-hidden="true" />
              <select
                className="lang-select"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label={t("common.languageLabel")}
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <span className={`connection-pill ${connection ? "online" : "offline"}`}>
              <i />
              {connection ? t("common.online") : t("common.offline")}
            </span>

            <button
              className="theme-button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Switch colour theme"
            >
              {theme === "dark" ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
              <span className="theme-btn-text">{theme === "dark" ? t("common.lightTheme") : t("common.darkTheme")}</span>
            </button>

            <button
              className="mobile-menu-button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
            >
              {menuOpen ? t("common.close") : t("common.menu")}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content mx-auto w-full">
        {(backendStatus.state === "stale" || backendStatus.state === "offline") && (
          <div className="notice-banner warning-box" role="alert" style={{ marginBottom: "1rem" }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <strong>
                {backendStatus.state === "stale"
                  ? t("common.backendStaleTitle")
                  : t("common.backendOfflineTitle")}
              </strong>
              <p>
                {backendStatus.state === "stale"
                  ? t("common.backendStaleBody", { version: backendStatus.version })
                  : t("common.backendOfflineBody")}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={() => {
                checkBackendHealth();
                refreshCounts();
              }}
            >
              {t("common.retry")}
            </button>
          </div>
        )}
        <Suspense fallback={<div className="panel loading-panel">{t("common.loading")}</div>}>
          {page === "overview" && <Overview onNavigate={navigate} recordCount={recordCount} />}
          {page === "doctor" && <DiseaseDoctor />}
          {page === "irrigation" && <IrrigationAdvisor />}
          {page === "yield" && <YieldPredictor />}
          {page === "assistant" && <AiAssistant />}
          {page === "weather" && <Weather />}
          {page === "dashboard" && <FarmDashboard onNavigate={navigate} />}
          {page === "records" && <RecordsPage onChange={refreshCounts} />}
          {page === "knowledge" && <KnowledgeCentre />}
          {page === "schemes" && <SchemesPage />}
          {page === "calendar" && <FarmCalendar />}
          {page === "expenses" && <ExpenseTracker />}
          {page === "notifications" && <NotificationsCenter />}
          {page === "tools" && <FieldTools />}
        </Suspense>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span className="footer-brand">{t("common.appName")}</span>
          <span>{t("footer.tagline")}</span>
          <span>{t("footer.sources")}</span>
        </div>
      </footer>

      <MobileBottomNav activePage={page} onNavigate={navigate} />
    </div>
  );
}

function Overview({ onNavigate, recordCount }) {
  const { t } = useI18n();
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    getRecords()
      .then((records) => setRecent(records.slice(0, 3)))
      .catch(() => setRecent([]));
  }, [recordCount]);

  const quickTools = [
    { id: "doctor", icon: Camera, title: t("home.toolCards.doctorTitle"), desc: t("home.toolCards.doctorDesc"), accent: "clay" },
    { id: "irrigation", icon: Droplets, title: t("home.toolCards.irrigationTitle"), desc: t("home.toolCards.irrigationDesc"), accent: "forest" },
    { id: "yield", icon: TrendingUp, title: t("home.toolCards.yieldTitle"), desc: t("home.toolCards.yieldDesc"), accent: "olive" },
    { id: "assistant", icon: MessageSquareText, title: t("home.toolCards.assistantTitle"), desc: t("home.toolCards.assistantDesc"), accent: "clay" },
    { id: "knowledge", icon: BookOpen, title: t("home.toolCards.knowledgeTitle"), desc: t("home.toolCards.knowledgeDesc"), accent: "forest" },
    { id: "schemes", icon: Landmark, title: t("home.toolCards.schemesTitle"), desc: t("home.toolCards.schemesDesc"), accent: "olive" },
    { id: "calendar", icon: CalendarDays, title: t("home.toolCards.calendarTitle"), desc: t("home.toolCards.calendarDesc"), accent: "forest" },
    { id: "dashboard", icon: Sprout, title: t("home.toolCards.dashboardTitle"), desc: t("home.toolCards.dashboardDesc"), accent: "clay" }
  ];

  return (
    <div className="page-stack overview-page premium-overview">
      <section className="premium-hero" aria-label={t("common.appName")}>
        <div className="premium-hero-image" />
        <div className="premium-hero-overlay" />
        <div className="premium-hero-content">
          <div className="premium-eyebrow">
            <span className="eyebrow-line" /> {t("home.eyebrow")}
          </div>
          <h1>
            {t("home.heroTitle1")}
            <br />
            <em>{t("home.heroTitle2")}</em>
          </h1>
          <p>{t("home.heroDesc")}</p>
          <div className="premium-hero-actions">
            <button className="premium-button premium-button-gold" onClick={() => onNavigate("doctor")}>
              {t("home.ctaDoctor")} <span>↗</span>
            </button>
            <button className="premium-button premium-button-glass" onClick={() => onNavigate("assistant")}>
              {t("home.ctaAssistant")}
            </button>
          </div>
          <div className="premium-hero-note">
            <span>01</span> {t("home.note1")} <i /> <span>02</span> {t("home.note2")}
          </div>
        </div>
        <div className="premium-hero-sidecard">
          <span className="sidecard-overline">{t("home.sideOverline")}</span>
          <div className="sidecard-divider" />
          <p>{t("home.sideQuote")}</p>
          <span className="sidecard-caption">{t("home.sideCaption")}</span>
          <button onClick={() => onNavigate("dashboard")}>
            {t("home.sideBtn")} <span>↗</span>
          </button>
        </div>
        <div className="premium-hero-caption">
          <span>{t("home.captionLeft")}</span>
          <span>{t("home.captionRight")}</span>
        </div>
      </section>

      <section className="premium-metrics" aria-label={t("home.quickToolsKicker")}>
        <button className="premium-metric" onClick={() => onNavigate("weather")}>
          <span className="metric-icon">☼</span>
          <span>
            <small>{t("home.metricWeatherKicker")}</small>
            <strong>{t("home.metricWeatherTitle")}</strong>
            <em>{t("home.metricWeatherSub")}</em>
          </span>
          <b>↗</b>
        </button>
        <button className="premium-metric" onClick={() => onNavigate("doctor")}>
          <span className="metric-icon">⌖</span>
          <span>
            <small>{t("home.metricDoctorKicker")}</small>
            <strong>{t("home.metricDoctorTitle")}</strong>
            <em>{t("home.metricDoctorSub")}</em>
          </span>
          <b>↗</b>
        </button>
        <button className="premium-metric" onClick={() => onNavigate("records")}>
          <span className="metric-icon">▤</span>
          <span>
            <small>{t("home.metricRecordsKicker")}</small>
            <strong>{t("home.metricRecordsTitle", { count: recordCount })}</strong>
            <em>{t("home.metricRecordsSub")}</em>
          </span>
          <b>↗</b>
        </button>
        <button className="premium-metric" onClick={() => onNavigate("schemes")}>
          <span className="metric-icon">✧</span>
          <span>
            <small>{t("home.metricSchemesKicker")}</small>
            <strong>{t("home.metricSchemesTitle")}</strong>
            <em>{t("home.metricSchemesSub")}</em>
          </span>
          <b>↗</b>
        </button>
      </section>

      <section className="quick-tools-section">
        <div className="premium-section-heading">
          <div>
            <p className="section-kicker">{t("home.quickToolsKicker")}</p>
            <h2>{t("home.quickToolsTitle")}</h2>
          </div>
          <p>{t("home.quickToolsSub")}</p>
        </div>
        <div className="quick-tools-grid">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button key={tool.id} type="button" className="quick-tool-card" onClick={() => onNavigate(tool.id)}>
                <span className={`quick-tool-icon tone-${tool.accent}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3>{tool.title}</h3>
                <p>{tool.desc}</p>
                <span className="quick-tool-arrow">↗</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="premium-intro-section">
        <div className="premium-intro-image-wrap">
          <div className="premium-intro-image" />
          <div className="premium-image-stamp">
            <span>{t("home.stampTop")}</span>
            <strong>{t("home.stampMid")}</strong>
            <span>{t("home.stampBottom")}</span>
          </div>
        </div>
        <div className="premium-intro-copy">
          <p className="section-kicker">{t("home.introKicker")}</p>
          <h2>
            {t("home.introTitle1")}
            <br />
            {t("home.introTitle2")}
          </h2>
          <p>{t("home.introDesc")}</p>
          <div className="intro-detail-row">
            <span className="intro-detail-number">01</span>
            <span>
              <strong>{t("home.introPoint1Title")}</strong>
              <small>{t("home.introPoint1Sub")}</small>
            </span>
          </div>
          <div className="intro-detail-row">
            <span className="intro-detail-number">02</span>
            <span>
              <strong>{t("home.introPoint2Title")}</strong>
              <small>{t("home.introPoint2Sub")}</small>
            </span>
          </div>
          <button className="premium-text-link" onClick={() => onNavigate("records")}>
            {t("home.introCta")} <span>↗</span>
          </button>
        </div>
      </section>

      <FarmMediaShowcase />

      <section className="premium-process-section">
        <div className="premium-section-heading">
          <div>
            <p className="section-kicker">{t("home.processKicker")}</p>
            <h2>
              {t("home.processTitle1")}
              <br />
              <em>{t("home.processTitle2")}</em>
            </h2>
          </div>
          <p>{t("home.processSub")}</p>
        </div>
        <div className="premium-process-grid">
          <article className="premium-process-card">
            <span>{t("home.step1Label")}</span>
            <div className="process-icon">⌖</div>
            <h3>{t("home.step1Title")}</h3>
            <p>{t("home.step1Desc")}</p>
            <div className="process-rule" />
          </article>
          <article className="premium-process-card">
            <span>{t("home.step2Label")}</span>
            <div className="process-icon">◷</div>
            <h3>{t("home.step2Title")}</h3>
            <p>{t("home.step2Desc")}</p>
            <div className="process-rule" />
          </article>
          <article className="premium-process-card">
            <span>{t("home.step3Label")}</span>
            <div className="process-icon">↗</div>
            <h3>{t("home.step3Title")}</h3>
            <p>{t("home.step3Desc")}</p>
            <div className="process-rule" />
          </article>
        </div>
      </section>

      <section className="premium-bottom-grid">
        <article className="premium-weather-card">
          <div className="weather-card-orbit">☼</div>
          <p className="section-kicker">{t("home.bottomWeatherKicker")}</p>
          <h2>{t("home.bottomWeatherTitle")}</h2>
          <p>{t("home.bottomWeatherDesc")}</p>
          <button className="premium-button premium-button-dark" onClick={() => onNavigate("weather")}>
            {t("home.bottomWeatherBtn")} <span>↗</span>
          </button>
        </article>
        <article className="premium-recent-card">
          <div className="premium-recent-heading">
            <div>
              <p className="section-kicker">{t("home.bottomJournalKicker")}</p>
              <h2>{t("home.bottomJournalTitle")}</h2>
            </div>
            <button className="premium-text-link" onClick={() => onNavigate("records")}>
              {t("home.bottomJournalViewAll")} ↗
            </button>
          </div>
          {recent.length ? (
            <div className="premium-recent-list">
              {recent.map((record) => (
                <div className="premium-recent-item" key={record.id}>
                  <span className="recent-crop-mark">{record.crop.slice(0, 1)}</span>
                  <div>
                    <strong>
                      {record.crop} · {record.farmer}
                    </strong>
                    <span>
                      {t(`common.soils.${record.soil}`)} · {record.moisture}% · {record.date}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-copy">{t("home.bottomJournalEmpty")}</p>
          )}
        </article>
      </section>

      <section className="premium-closing-note">
        <span className="closing-monogram">K</span>
        <div>
          <p className="section-kicker">{t("home.closingKicker")}</p>
          <h2>{t("home.closingTitle")}</h2>
          <p>{t("home.closingDesc")}</p>
        </div>
        <button className="premium-text-link" onClick={() => onNavigate("assistant")}>
          {t("home.closingBtn")} ↗
        </button>
      </section>
    </div>
  );
}

function RecordsPage({ onChange }) {
  const { t } = useI18n();
  const [records, setRecords] = useState([]);
  const [allCrops, setAllCrops] = useState(BASE_FILTER_CROPS);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [soil, setSoil] = useState("All");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      getRecords({ search, category, soil })
        .then((data) => {
          if (!active) return;
          setRecords(data);
          setMessage("");
          const merged = new Set([...BASE_FILTER_CROPS, ...data.map((r) => r.crop).filter(Boolean)]);
          setAllCrops([...merged]);
        })
        .catch((error) => {
          if (active) setMessage(error.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, soil, refresh]);

  async function saveRecord(data) {
    try {
      if (editing) {
        const updated = await updateRecord(editing.id, data);
        setMessage(t("records.updatedMsg", { id: updated.id }));
        setEditing(null);
      } else {
        const created = await addRecord(data);
        setMessage(t("records.savedMsg", { id: created.id }));
      }
      setRefresh((value) => value + 1);
      onChange();
      return { ok: true };
    } catch (error) {
      setMessage(error.message);
      return { ok: false, message: error.message };
    }
  }

  async function editRecord(record) {
    try {
      const fullRecord = await getRecord(record.id);
      setEditing(fullRecord);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function removeRecord(id) {
    if (!window.confirm(t("records.confirmDelete"))) return;
    try {
      await deleteRecord(id);
      setMessage(t("records.deletedMsg", { id }));
      if (editing?.id === id) setEditing(null);
      setRefresh((value) => value + 1);
      onChange();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("records.kicker")}</p>
          <h1>{t("records.title")}</h1>
          <p>{t("records.subtitle")}</p>
        </div>
        <div className="records-total">
          <strong>{records.length}</strong>
          <span>{t("records.matchingRecords")}</span>
        </div>
      </section>
      <div className="records-layout">
        <RecordForm editing={editing} onSave={saveRecord} onCancel={() => setEditing(null)} />
        <section className="records-results">
          <div className="panel filters-panel">
            <div className="filter-header">
              <div>
                <div className="section-kicker">{t("records.kicker")}</div>
                <h2>{t("nav.records")}</h2>
              </div>
            </div>
            <input
              className="search-input"
              type="search"
              placeholder={t("records.searchPlaceholder")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t("records.searchPlaceholder")}
            />
            <div className="filter-row">
              <label>
                {t("records.cropFilter")}
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="All">{t("common.all")}</option>
                  {allCrops.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label>
                {t("records.soilFilter")}
                <select value={soil} onChange={(event) => setSoil(event.target.value)}>
                  <option value="All">{t("common.all")}</option>
                  <option value="Dry">{t("common.soils.Dry")}</option>
                  <option value="Medium">{t("common.soils.Medium")}</option>
                  <option value="Wet">{t("common.soils.Wet")}</option>
                </select>
              </label>
            </div>
          </div>
          {message && <p className="status-message" role="status">{message}</p>}
          {loading ? (
            <div className="panel loading-panel">{t("records.loadingRecords")}</div>
          ) : records.length ? (
            <div className="records-grid">
              {records.map((record) => (
                <RecordCard key={record.id} record={record} onEdit={editRecord} onDelete={removeRecord} />
              ))}
            </div>
          ) : (
            <div className="panel empty-state">
              <span>▤</span>
              <h3>{t("records.emptyTitle")}</h3>
              <p>{t("records.emptyDesc")}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default App;
