import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext.jsx";

export default function FieldTools() {
  const { t, lang } = useI18n();
  const [profile, setProfile] = useState({ name: "", crop: "Tomato", soil: "Medium" });
  const [profileMessage, setProfileMessage] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [moisture, setMoisture] = useState(60);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const canvasRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("khetoraProfile");
      if (saved) setProfile(JSON.parse(saved));
    } catch {
      localStorage.removeItem("khetoraProfile");
    }
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo);
    };
  }, [photo]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);
    context.fillStyle = isDark ? "#1d2a23" : "#f7f3ea";
    context.fillRect(0, 0, width, height);
    const values = [moisture, Math.min(100, moisture + 14), Math.max(10, 100 - moisture / 2)];
    const labels = [t("records.moisture").slice(0, 12), "Leaf Index", "Field Index"];
    const colors = ["#a77b4e", isDark ? "#d8c39a" : "#17372d", "#5d7355"];
    context.strokeStyle = isDark ? "rgba(231,225,211,0.22)" : "#d8d4c9";
    context.beginPath();
    context.moveTo(42, 190);
    context.lineTo(580, 190);
    context.stroke();
    values.forEach((value, index) => {
      const barHeight = value * 1.35;
      const x = 74 + index * 175;
      const y = 190 - barHeight;
      context.fillStyle = colors[index];
      context.fillRect(x, y, 100, barHeight);
      context.fillStyle = isDark ? "#eee9df" : "#17372d";
      context.font = "bold 16px sans-serif";
      context.fillText(`${Math.round(value)}%`, x + 30, y - 9);
      context.font = "13px sans-serif";
      context.fillText(labels[index], x + 8, 216);
    });
  }, [moisture, isDark, lang, t]);

  function saveProfile(event) {
    event.preventDefault();
    if (!profile.name.trim()) {
      setProfileMessage(t("records.farmerPlaceholder"));
      return;
    }
    localStorage.setItem("khetoraProfile", JSON.stringify({ ...profile, name: profile.name.trim() }));
    setProfileMessage(`${t("common.save")} (${profile.name.trim()})`);
  }

  function previewFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoName("JPG / PNG / WEBP");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoName("< 5 MB");
      return;
    }
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
    setPhotoName(`${file.name}`);
  }

  async function sendReminder() {
    if (!("Notification" in window)) {
      setNotificationMessage("Web Notifications unsupported in this browser.");
      return;
    }
    try {
      const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
      if (permission !== "granted") {
        setNotificationMessage("Permission not granted.");
        return;
      }
      new Notification(t("common.appName"), { body: t("records.formSubtitle") });
      setNotificationMessage("OK");
    } catch {
      setNotificationMessage("Notification unavailable.");
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("tools.kicker")}</p>
          <h1>{t("tools.title")}</h1>
          <p>{t("tools.subtitle")}</p>
        </div>
      </section>

      <div className="tools-grid">
        <section className="panel tool-card">
          <h2>{t("tools.profileTitle")}</h2>
          <p className="panel-description">{t("tools.profileDesc")}</p>
          <form onSubmit={saveProfile} className="tool-form">
            <label className="field-label">
              {t("records.farmerName")}
              <input
                value={profile.name}
                onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                placeholder={t("records.farmerPlaceholder")}
              />
            </label>
            <label className="field-label">
              {t("records.crop")}
              <select value={profile.crop} onChange={(event) => setProfile({ ...profile, crop: event.target.value })}>
                <option value="Tomato">Tomato</option>
                <option value="Rice">Rice</option>
                <option value="Chilli">Chilli</option>
                <option value="Wheat">Wheat</option>
              </select>
            </label>
            <label className="field-label">
              {t("records.soil")}
              <select value={profile.soil} onChange={(event) => setProfile({ ...profile, soil: event.target.value })}>
                <option value="Dry">{t("common.soils.Dry")}</option>
                <option value="Medium">{t("common.soils.Medium")}</option>
                <option value="Wet">{t("common.soils.Wet")}</option>
              </select>
            </label>
            <button className="btn btn-forest touch-btn" type="submit">{t("tools.profileSave")}</button>
          </form>
          {profileMessage && <p className="helper-text" role="status">{profileMessage}</p>}
        </section>

        <section className="panel tool-card">
          <h2>{t("tools.dropTitle")}</h2>
          <p className="panel-description">{t("tools.dropDesc")}</p>
          <label
            className={`drop-zone ${dragging ? "dragging" : ""}`}
            onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={(event) => { event.preventDefault(); setDragging(false); }}
            onDrop={(event) => { event.preventDefault(); setDragging(false); previewFile(event.dataTransfer.files[0]); }}
          >
            <input type="file" accept="image/*" onChange={(event) => previewFile(event.target.files[0])} />
            <span className="drop-icon">＋</span>
            <strong>{t("tools.dropTitle")}</strong>
            <span>max 5 MB</span>
          </label>
          {photo && <img className="crop-preview" src={photo} alt="Crop preview" />}
          {photoName && <p className="helper-text">{photoName}</p>}
        </section>

        <section className="panel tool-card canvas-tool">
          <h2>{t("tools.canvasTitle")}</h2>
          <p className="panel-description">{t("tools.canvasDesc")}</p>
          <label className="field-label moisture-label">
            {t("records.moisture")} <strong>{moisture}/100</strong>
            <input
              className="range-input"
              type="range"
              min="0"
              max="100"
              value={moisture}
              onChange={(event) => setMoisture(Number(event.target.value))}
            />
          </label>
          <canvas ref={canvasRef} width="620" height="245" className="moisture-canvas" />
          <p className="demo-note">{t("tools.canvasNote")}</p>
        </section>

        <section className="panel tool-card">
          <h2>{t("tools.notifTitle")}</h2>
          <p className="panel-description">{t("tools.notifDesc")}</p>
          <div className="notification-art">♧</div>
          <button className="btn btn-clay touch-btn" onClick={sendReminder}>{t("tools.notifBtn")}</button>
          {notificationMessage && <p className="helper-text" role="status">{notificationMessage}</p>}
        </section>
      </div>
    </div>
  );
}
