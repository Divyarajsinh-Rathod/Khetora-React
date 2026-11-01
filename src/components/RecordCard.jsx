// Reusable component: shows one record. Buttons call functions given by App.
function RecordCard({ record, onEdit, onDelete }) {
  return (
    <article className="card">
      <div className="card-top">
        <h3>{record.crop}</h3>
        <span className={`badge ${record.soil.toLowerCase()}`}>{record.soil}</span>
      </div>
      <p><strong>Farmer:</strong> {record.farmer}</p>
      <p><strong>Moisture:</strong> {record.moisture}/100</p>
      <p><strong>Date:</strong> {record.date}</p>
      <p className="note">{record.note || "No note added."}</p>
      <div className="actions">
        <button className="btn small" onClick={() => onEdit(record)}>Edit</button>
        <button className="btn small danger" onClick={() => onDelete(record.id)}>Delete</button>
      </div>
    </article>
  );
}

export default RecordCard;
