import { useEffect, useState } from "react";
import { Bell, Check, RefreshCw, Trash2 } from "lucide-react";
import {
  deleteNotification,
  getNotifications,
  getPreferences,
  markNotificationRead,
  savePreferences,
  syncNotifications
} from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const PREF_KEYS = ["weather", "irrigation", "disease", "activities", "schemes"];

export default function NotificationsCenter() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [prefs, setPrefs] = useState({ weather: true, irrigation: true, disease: true, activities: true, schemes: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load();
    getPreferences()
      .then((res) => {
        if (res?.notificationPrefs) setPrefs((prev) => ({ ...prev, ...res.notificationPrefs }));
      })
      .catch(() => {});
  }, []);

  async function load() {
    try {
      const res = await getNotifications();
      setItems(res.items || []);
      setUnread(res.unreadCount || 0);
    } catch {
      // ignore
    }
  }

  async function handleSync() {
    setBusy(true);
    try {
      const res = await syncNotifications([]);
      setItems(res.items || []);
      setUnread(res.unreadCount || 0);
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  }

  async function togglePref(key) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await savePreferences({ notificationPrefs: next });
    } catch {
      // ignore
    }
  }

  async function handleMarkRead(id) {
    await markNotificationRead(id);
    load();
  }

  async function handleDelete(id) {
    await deleteNotification(id);
    load();
  }

  function formatAlertTitle(rawTitle) {
    if (!rawTitle) return "";
    if (rawTitle.startsWith("WEATHER_ADVISORY:")) {
      const code = rawTitle.split(":")[1];
      return t(`weather.advisoryMessages.${code}.title`);
    }
    if (rawTitle.startsWith("IRRIGATION_REMINDER:")) {
      return `${t("nav.irrigation")} · ${rawTitle.split(":")[1]}`;
    }
    if (rawTitle.startsWith("ACTIVITY_DUE:")) {
      return `${t("nav.calendar")} · ${rawTitle.split(":")[1]}`;
    }
    return rawTitle;
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("notifications.kicker")}</p>
          <h1>{t("notifications.title")}</h1>
          <p>{t("notifications.subtitle")}</p>
        </div>
        <button type="button" className="btn btn-forest touch-btn" onClick={handleSync} disabled={busy}>
          <RefreshCw size={15} aria-hidden="true" /> {t("notifications.syncBtn")} ({unread})
        </button>
      </section>

      <div className="two-col-workspace">
        <section className="panel module-card">
          <h2>{t("notifications.prefsTitle")}</h2>
          <div className="prefs-toggle-list">
            {PREF_KEYS.map((key) => (
              <label key={key} className="pref-toggle-row">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={() => togglePref(key)}
                />
                <span>{t(`notifications.prefs.${key}`)}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="panel module-card">
          {items.length === 0 ? (
            <div className="empty-state">
              <Bell size={32} aria-hidden="true" />
              <p>{t("notifications.empty")}</p>
            </div>
          ) : (
            <div className="activity-list">
              {items.map((n) => (
                <article key={n.id} className={`activity-row ${n.is_read ? "is-done" : ""}`}>
                  <div className="activity-main">
                    <span className="scheme-domain-tag">{n.source}</span>
                    <strong>{formatAlertTitle(n.title)}</strong>
                    <p>{n.message}</p>
                  </div>
                  <div className="activity-actions">
                    {!n.is_read && (
                      <button type="button" className="btn btn-small btn-outline" onClick={() => handleMarkRead(n.id)}>
                        <Check size={13} /> {t("notifications.markRead")}
                      </button>
                    )}
                    <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(n.id)} aria-label={t("common.delete")}>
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
