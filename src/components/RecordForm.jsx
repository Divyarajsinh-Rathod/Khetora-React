import { useEffect, useState } from "react";
import { useI18n } from "../i18n/LanguageContext.jsx";

const cropTargets = { Tomato: 60, Rice: 75, Chilli: 55, Wheat: 45, Cotton: 50, Maize: 55, Potato: 65, Onion: 55 };
const PRESET_CROPS = [
  "Tomato", "Rice", "Chilli", "Wheat", "Maize", "Cotton", "Groundnut", "Soybean",
  "Sugarcane", "Potato", "Onion", "Brinjal", "Okra", "Mango", "Banana", "Rose", "Marigold", "Tulsi"
];

function getLocalToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function RecordForm({ editing, onSave, onCancel }) {
  const { t } = useI18n();
  const makeBlank = () => ({ farmer: "", crop: "Tomato", soil: "Medium", moisture: 60, date: getLocalToday(), note: "" });
  const [form, setForm] = useState(makeBlank);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [noteHint, setNoteHint] = useState("");

  useEffect(() => {
    setForm(editing ? { ...editing } : makeBlank());
    setFeedback(editing ? `${t("records.formEditTitle")} #${editing.id}` : t("records.formSubtitle"));
    setNoteHint(t("records.shortcutHint"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const cropChoices = editing?.crop && !PRESET_CROPS.includes(editing.crop)
    ? [editing.crop, ...PRESET_CROPS]
    : PRESET_CROPS;

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === "moisture" ? Number(value) : value }));
    if (name === "crop") {
      const target = cropTargets[value] ?? 60;
      setFeedback(`${value}: ${target}/100`);
    }
    if (name === "moisture") {
      const target = cropTargets[form.crop] ?? 60;
      setFeedback(
        value < target - 15
          ? `${value}/100 (< ${target - 15})`
          : value > target + 15
            ? `${value}/100 (> ${target + 15})`
            : `${value}/100 (~${target})`
      );
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.farmer.trim() || !form.crop.trim() || !form.date) {
      setFeedback(t("records.formSubtitle"));
      return;
    }
    if (!Number.isInteger(Number(form.moisture)) || form.moisture < 0 || form.moisture > 100) {
      setFeedback("0 – 100");
      return;
    }
    setBusy(true);
    const result = await onSave({ ...form, farmer: form.farmer.trim(), note: form.note.trim() });
    setBusy(false);
    if (result?.ok) {
      setForm(makeBlank());
      setFeedback(editing ? t("records.submitEdit") : t("records.submitAdd"));
    } else if (result?.message) {
      setFeedback(result.message);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form className="panel record-form" onSubmit={submit}>
      <div className="section-kicker">{t("records.kicker")}</div>
      <div className="panel-heading">
        <div>
          <h2>{editing ? t("records.formEditTitle") : t("records.formAddTitle")}</h2>
          <p>{t("records.formSubtitle")}</p>
        </div>
        <span className="mini-icon">✎</span>
      </div>
      <label className="field-label">
        {t("records.farmerName")}
        <input
          name="farmer"
          value={form.farmer}
          onChange={update}
          maxLength="80"
          placeholder={t("records.farmerPlaceholder")}
          required
        />
      </label>
      <div className="form-two-col">
        <label className="field-label">
          {t("records.crop")}
          <select name="crop" value={form.crop} onChange={update} required>
            {cropChoices.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field-label">
          {t("records.soil")}
          <select name="soil" value={form.soil} onChange={update}>
            <option value="Dry">{t("common.soils.Dry")}</option>
            <option value="Medium">{t("common.soils.Medium")}</option>
            <option value="Wet">{t("common.soils.Wet")}</option>
          </select>
        </label>
      </div>
      <label className="field-label moisture-label">
        {t("records.moisture")} <strong>{form.moisture}/100</strong>
        <input
          className="range-input"
          type="range"
          name="moisture"
          min="0"
          max="100"
          value={form.moisture}
          onChange={update}
        />
        <span className="range-ends">
          <span>{t("records.dryEnd")}</span>
          <span>{t("records.moistEnd")}</span>
        </span>
      </label>
      <label className="field-label">
        {t("records.date")}
        <input type="date" name="date" value={form.date} onChange={update} required />
      </label>
      <label className="field-label">
        {t("records.note")}
        <textarea
          name="note"
          rows="4"
          value={form.note}
          maxLength="1000"
          onChange={update}
          onFocus={() => setNoteHint(t("records.notePlaceholder"))}
          onBlur={() => setNoteHint(t("records.shortcutHint"))}
          onKeyDown={handleKeyDown}
          placeholder={t("records.notePlaceholder")}
        />
      </label>
      <p className="helper-text">{noteHint || t("records.shortcutHint")}</p>
      {feedback && <p className="form-feedback" role="status">{feedback}</p>}
      <div className="button-row">
        <button className="btn btn-clay touch-btn" type="submit" disabled={busy}>
          {busy ? t("common.saving") : editing ? t("records.submitEdit") : t("records.submitAdd")}
        </button>
        {editing && (
          <button className="btn btn-light touch-btn" type="button" onClick={onCancel}>
            {t("common.cancel")}
          </button>
        )}
      </div>
      <p className="demo-note">{t("records.demoDisclaimer")}</p>
    </form>
  );
}
