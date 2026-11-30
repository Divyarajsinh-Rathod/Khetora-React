import { useEffect, useState } from "react";
import {
  Bell, BookOpen, CalendarDays, ClipboardList, Landmark,
  Save, Sprout, Wallet, Wrench
} from "lucide-react";
import { getDashboard, savePreferences } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const SOIL_OPTIONS = ["Loamy", "Black Cotton", "Alluvial", "Clay", "Red Laterite", "Sandy"];

export default function FarmDashboard({ onNavigate }) {
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    farm_name: "My Khetora Farm",
    farmer_name: "",
    location_name: "",
    state: "",
    district: "",
    land_area: "2",
    area_unit: "acre",
    soil_type: "Loamy",
    cropsText: "Tomato, Wheat"
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const res = await getDashboard();
      setData(res);
      if (res.preferences) {
        const p = res.preferences;
        setForm({
          farm_name: p.farm_name || "My Khetora Farm",
          farmer_name: p.farmer_name || "",
          location_name: p.location_name || "",
          state: p.state || "",
          district: p.district || "",
          land_area: String(p.land_area || "2"),
          area_unit: p.area_unit || "acre",
          soil_type: p.soil_type || "Loamy",
          cropsText: Array.isArray(p.crops) ? p.crops.join(", ") : "Tomato, Wheat"
        });
      }
    } catch {
      // ignore if backend down
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setToast("");
    try {
      const cropsArr = form.cropsText.split(",").map((s) => s.trim()).filter(Boolean);
      await savePreferences({
        farm_name: form.farm_name,
        farmer_name: form.farmer_name,
        location_name: form.location_name,
        state: form.state,
        district: form.district,
        land_area: Number(form.land_area) || 2,
        area_unit: form.area_unit,
        soil_type: form.soil_type,
        crops: cropsArr
      });
      setToast(t("dashboard.savedToast"));
      loadDashboard();
    } catch (err) {
      setToast(err.message);
    } finally {
      setSaving(false);
    }
  }

  const hubLinks = [
    { id: "records", label: t("nav.records"), icon: ClipboardList },
    { id: "knowledge", label: t("nav.knowledge"), icon: BookOpen },
    { id: "schemes", label: t("nav.schemes"), icon: Landmark },
    { id: "calendar", label: t("nav.calendar"), icon: CalendarDays },
    { id: "expenses", label: t("nav.expenses"), icon: Wallet },
    { id: "notifications", label: t("nav.notifications"), icon: Bell, badge: data?.unreadNotifications },
    { id: "tools", label: t("nav.tools"), icon: Wrench }
  ];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("dashboard.kicker")}</p>
          <h1>{t("dashboard.title")}</h1>
          <p>{t("dashboard.subtitle")}</p>
        </div>
        <div className="weather-source-pill">
          <Sprout size={14} aria-hidden="true" /> {form.farm_name || "Khetora"}
        </div>
      </section>

      <section className="hub-shortcuts-grid" aria-label={t("nav.farmHub")}>
        {hubLinks.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" className="hub-shortcut-card" onClick={() => onNavigate(item.id)}>
              <Icon size={20} aria-hidden="true" />
              <strong>{item.label}</strong>
              {item.badge > 0 && <span className="notif-count-badge">{item.badge}</span>}
            </button>
          );
        })}
      </section>

      <section className="dashboard-stats-grid">
        <div className="summary-stat-box">
          <span>{t("dashboard.statRecords")}</span>
          <strong>{data?.recentRecords?.length ?? 0}</strong>
        </div>
        <div className="summary-stat-box">
          <span>{t("dashboard.statDiagnoses")}</span>
          <strong>{data?.recentDiagnoses?.length ?? 0}</strong>
        </div>
        <div className="summary-stat-box">
          <span>{t("dashboard.statActivities")}</span>
          <strong>{data?.upcomingActivities?.length ?? 0}</strong>
        </div>
        <div className="summary-stat-box">
          <span>{t("dashboard.statExpenses")}</span>
          <strong>₹{(data?.totalExpenses ?? 0).toLocaleString("en-IN")}</strong>
        </div>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <h2>{t("dashboard.profileTitle")}</h2>
          <form onSubmit={handleSave} className="stacked-form">
            <div className="form-two-col">
              <label className="field-label">
                {t("dashboard.farmName")}
                <input value={form.farm_name} onChange={(e) => setForm({ ...form, farm_name: e.target.value })} maxLength={80} />
              </label>
              <label className="field-label">
                {t("dashboard.farmerName")}
                <input value={form.farmer_name} onChange={(e) => setForm({ ...form, farmer_name: e.target.value })} maxLength={80} />
              </label>
            </div>
            <label className="field-label">
              {t("dashboard.location")}
              <input value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })} maxLength={120} />
            </label>
            <div className="form-two-col">
              <label className="field-label">
                {t("dashboard.state")}
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} maxLength={80} />
              </label>
              <label className="field-label">
                {t("dashboard.district")}
                <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} maxLength={80} />
              </label>
            </div>
            <div className="form-two-col">
              <label className="field-label">
                {t("dashboard.area")} ({t(`common.${form.area_unit}s`)})
                <input type="number" min="0.1" step="0.1" value={form.land_area} onChange={(e) => setForm({ ...form, land_area: e.target.value })} />
              </label>
              <label className="field-label">
                {t("dashboard.soilType")}
                <select value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })}>
                  {SOIL_OPTIONS.map((s) => <option key={s} value={s}>{t(`common.soils.${s}`)}</option>)}
                </select>
              </label>
            </div>
            <label className="field-label">
              {t("dashboard.cropsSelected")}
              <input value={form.cropsText} onChange={(e) => setForm({ ...form, cropsText: e.target.value })} />
            </label>
            <button type="submit" className="btn btn-forest touch-btn" disabled={saving}>
              <Save size={15} aria-hidden="true" /> {saving ? t("common.saving") : t("dashboard.saveProfileBtn")}
            </button>
            {toast && <p className="status-message" role="status">{toast}</p>}
          </form>
        </section>

        <section className="dashboard-feeds-col">
          <article className="panel module-card">
            <div className="panel-heading">
              <h3>{t("dashboard.recentObsTitle")}</h3>
              <button type="button" className="text-button" onClick={() => onNavigate("records")}>{t("home.bottomJournalViewAll")} →</button>
            </div>
            {data?.recentRecords?.length ? (
              <div className="mini-list">
                {data.recentRecords.map((r) => (
                  <div key={r.id} className="mini-list-row">
                    <strong>{r.crop} · {r.farmer}</strong>
                    <span>{t(`common.soils.${r.soil}`)} · {r.moisture}% · {r.date}</span>
                  </div>
                ))}
              </div>
            ) : <p className="empty-copy">{t("home.bottomJournalEmpty")}</p>}
          </article>

          <article className="panel module-card">
            <div className="panel-heading">
              <h3>{t("dashboard.recentDiagTitle")}</h3>
              <button type="button" className="text-button" onClick={() => onNavigate("doctor")}>{t("nav.doctor")} →</button>
            </div>
            {data?.recentDiagnoses?.length ? (
              <div className="mini-list">
                {data.recentDiagnoses.map((d) => (
                  <div key={d.id} className="mini-list-row">
                    <strong>{d.identified_plant || d.crop_hint || "Plant"}</strong>
                    <span>{d.condition_name} · {new Date(d.created_at).toLocaleDateString(locale)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="empty-copy">{t("doctor.noHistory")}</p>}
          </article>

          <article className="panel module-card">
            <div className="panel-heading">
              <h3>{t("dashboard.upcomingTitle")}</h3>
              <button type="button" className="text-button" onClick={() => onNavigate("calendar")}>{t("nav.calendar")} →</button>
            </div>
            {data?.upcomingActivities?.length ? (
              <div className="mini-list">
                {data.upcomingActivities.map((a) => (
                  <div key={a.id} className="mini-list-row">
                    <strong>{a.title}</strong>
                    <span>{a.crop} · {a.activity_date}</span>
                  </div>
                ))}
              </div>
            ) : <p className="empty-copy">{t("calendar.empty")}</p>}
          </article>
        </section>
      </div>
    </div>
  );
}
