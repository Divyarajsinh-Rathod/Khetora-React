import { useEffect, useState } from "react";
import { Plus, Trash2, Wallet } from "lucide-react";
import { addExpense, deleteExpense, getExpenses } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const CATEGORIES = ["seeds", "fertilisers", "pesticides", "labour", "irrigation", "equipment", "other"];

function getLocalToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function ExpenseTracker() {
  const { t } = useI18n();
  const [data, setData] = useState({ items: [], total: 0, byCategory: {} });
  const [form, setForm] = useState({
    category: "seeds",
    crop: "Tomato",
    amount: "",
    expense_date: getLocalToday(),
    description: ""
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setData(await getExpenses());
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const amt = Number(form.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }
    setBusy(true);
    try {
      await addExpense({ ...form, amount: amt });
      setForm({ ...form, amount: "", description: "" });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    await deleteExpense(id);
    load();
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("expenses.kicker")}</p>
          <h1>{t("expenses.title")}</h1>
          <p>{t("expenses.subtitle")}</p>
        </div>
        <div className="records-total">
          <strong>₹{Number(data.total || 0).toLocaleString("en-IN")}</strong>
          <span>{t("expenses.totalLabel")}</span>
        </div>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <h2>{t("expenses.addTitle")}</h2>
          <form onSubmit={handleSubmit} className="stacked-form">
            <div className="form-two-col">
              <label className="field-label">
                {t("expenses.categoryLabel")}
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`expenses.categories.${c}`)}</option>)}
                </select>
              </label>
              <label className="field-label">
                {t("expenses.cropLabel")}
                <input value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} />
              </label>
            </div>
            <div className="form-two-col">
              <label className="field-label">
                {t("expenses.amountLabel")}
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </label>
              <label className="field-label">
                {t("expenses.dateLabel")}
                <input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} required />
              </label>
            </div>
            <label className="field-label">
              {t("expenses.descLabel")}
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t("expenses.descPlaceholder")}
              />
            </label>
            {error && <p className="error-message" role="alert">{error}</p>}
            <button type="submit" className="btn btn-clay touch-btn" disabled={busy}>
              <Plus size={15} aria-hidden="true" /> {t("expenses.addBtn")}
            </button>
          </form>

          {Object.keys(data.byCategory || {}).length > 0 && (
            <div className="expense-breakdown">
              <h3>{t("expenses.breakdownTitle")}</h3>
              {Object.entries(data.byCategory).map(([cat, amt]) => {
                const pct = data.total > 0 ? Math.round((amt / data.total) * 100) : 0;
                return (
                  <div key={cat} className="breakdown-row">
                    <div className="breakdown-label">
                      <span>{t(`expenses.categories.${cat}`) || cat}</span>
                      <strong>₹{Number(amt).toLocaleString("en-IN")} ({pct}%)</strong>
                    </div>
                    <div className="moisture-track"><span style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel module-card">
          {data.items.length === 0 ? (
            <div className="empty-state">
              <Wallet size={32} aria-hidden="true" />
              <p>{t("expenses.empty")}</p>
            </div>
          ) : (
            <div className="activity-list">
              {data.items.map((item) => (
                <article key={item.id} className="activity-row">
                  <div className="activity-main">
                    <span className="scheme-domain-tag">{t(`expenses.categories.${item.category}`) || item.category}</span>
                    <strong>₹{Number(item.amount).toLocaleString("en-IN")} · {item.crop}</strong>
                    <small>{item.expense_date}</small>
                    {item.description && <p>{item.description}</p>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(item.id)}
                    aria-label={t("common.delete")}
                  >
                    <Trash2 size={13} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
