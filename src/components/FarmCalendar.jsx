import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { addActivity, deleteActivity, getActivities, toggleActivityStatus } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const ACTIVITY_TYPES = [
  "sowing", "watering", "fertiliser", "pesticide", "pruning", "transplanting", "harvesting", "inspection"
];

function getLocalToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function FarmCalendar() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    title: "",
    activity_type: "watering",
    crop: "Tomato",
    activity_date: getLocalToday(),
    notes: ""
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setItems(await getActivities());
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!form.title.trim() || !form.crop.trim() || !form.activity_date) return;
    setBusy(true);
    try {
      await addActivity({ ...form, reminder_enabled: true });
      setForm({ ...form, title: "", notes: "" });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(item) {
    const nextStatus = item.status === "completed" ? "planned" : "completed";
    await toggleActivityStatus(item.id, nextStatus);
    load();
  }

  async function handleDelete(id) {
    await deleteActivity(id);
    load();
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("calendar.kicker")}</p>
          <h1>{t("calendar.title")}</h1>
          <p>{t("calendar.subtitle")}</p>
        </div>
        <div className="weather-source-pill">
          <CalendarDays size={14} aria-hidden="true" /> {items.length}
        </div>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <h2>{t("calendar.addTitle")}</h2>
          <form onSubmit={handleSubmit} className="stacked-form">
            <label className="field-label">
              {t("calendar.taskTitle")}
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("calendar.taskPlaceholder")}
                required
              />
            </label>
            <div className="form-two-col">
              <label className="field-label">
                {t("calendar.typeLabel")}
                <select value={form.activity_type} onChange={(e) => setForm({ ...form, activity_type: e.target.value })}>
                  {ACTIVITY_TYPES.map((tp) => <option key={tp} value={tp}>{t(`calendar.types.${tp}`)}</option>)}
                </select>
              </label>
              <label className="field-label">
                {t("calendar.cropLabel")}
                <input value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} required />
              </label>
            </div>
            <label className="field-label">
              {t("calendar.dateLabel")}
              <input type="date" value={form.activity_date} onChange={(e) => setForm({ ...form, activity_date: e.target.value })} required />
            </label>
            <label className="field-label">
              {t("calendar.notesLabel")}
              <textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
            {error && <p className="error-message" role="alert">{error}</p>}
            <button type="submit" className="btn btn-clay touch-btn" disabled={busy}>
              <Plus size={15} aria-hidden="true" /> {t("calendar.addBtn")}
            </button>
          </form>
        </section>

        <section className="panel module-card">
          {items.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={32} aria-hidden="true" />
              <p>{t("calendar.empty")}</p>
            </div>
          ) : (
            <div className="activity-list">
              {items.map((item) => (
                <article key={item.id} className={`activity-row ${item.status === "completed" ? "is-done" : ""}`}>
                  <div className="activity-main">
                    <span className="scheme-domain-tag">{t(`calendar.types.${item.activity_type}`)}</span>
                    <strong>{item.title}</strong>
                    <small>{item.crop} · {item.activity_date}</small>
                    {item.notes && <p>{item.notes}</p>}
                  </div>
                  <div className="activity-actions">
                    <button type="button" className="btn btn-small btn-outline" onClick={() => handleToggle(item)}>
                      {item.status === "completed" ? <RotateCcw size={13} /> : <CheckCircle2 size={13} />}
                      {item.status === "completed" ? t("calendar.reopen") : t("calendar.markDone")}
                    </button>
                    <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(item.id)} aria-label={t("common.delete")}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
