import { useI18n } from "../i18n/LanguageContext.jsx";

export default function RecordCard({ record, onEdit, onDelete }) {
  const { t } = useI18n();
  return (
    <article className="record-card">
      <div className="record-card-top">
        <div>
          <span className="record-id">#{record.id}</span>
          <h3>{record.crop}</h3>
        </div>
        <span className={`soil-badge ${record.soil.toLowerCase()}`}>{t(`common.soils.${record.soil}`) || record.soil}</span>
      </div>
      <div className="record-info-grid">
        <div>
          <span>{t("records.farmerName")}</span>
          <strong>{record.farmer}</strong>
        </div>
        <div>
          <span>{t("records.moisture")}</span>
          <strong>{record.moisture}%</strong>
        </div>
        <div>
          <span>{t("records.date")}</span>
          <strong>{record.date}</strong>
        </div>
      </div>
      <div className="moisture-track"><span style={{ width: `${record.moisture}%` }} /></div>
      <p className="record-note">{record.note || "—"}</p>
      <div className="record-actions">
        <button className="btn btn-small btn-outline" onClick={() => onEdit(record)}>{t("common.edit")}</button>
        <button className="btn btn-small btn-danger" onClick={() => onDelete(record.id)}>{t("common.delete")}</button>
      </div>
    </article>
  );
}
