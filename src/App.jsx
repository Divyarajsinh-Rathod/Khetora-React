import { useState, useEffect } from "react";
import RecordForm from "./components/RecordForm.jsx";
import RecordCard from "./components/RecordCard.jsx";
import SearchBar from "./components/SearchBar.jsx";
import { getRecords, addRecord, updateRecord, deleteRecord } from "./api.js";

function App() {
  const [records, setRecords] = useState([]);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // READ: load the saved records from the SQLite database when the page opens.
  useEffect(() => {
    getRecords()
      .then((data) => {
        setRecords(data);
        setMessage("");
      })
      .catch((error) => {
        setMessage(`${error.message} Make sure the Khetora backend is running on port 3001.`);
      })
      .finally(() => setLoading(false));
  }, []);

  // CREATE or UPDATE, depending on whether a record is being edited.
  async function handleSave(data) {
    try {
      if (editing) {
        const updated = await updateRecord(editing.id, data);
        setRecords((current) => current.map((record) => (record.id === updated.id ? updated : record)));
        setMessage("Field record updated successfully.");
        setEditing(null);
      } else {
        const created = await addRecord(data);
        setRecords((current) => [created, ...current]);
        setMessage("Field record saved successfully.");
      }
    } catch (error) {
      setMessage(error.message || "Could not save the field record.");
    }
  }

  // DELETE: ask for confirmation before deleting a record from SQLite.
  async function handleDelete(id) {
    if (!window.confirm("Delete this field record?")) return;

    try {
      await deleteRecord(id);
      setRecords((current) => current.filter((record) => record.id !== id));
      setMessage("Field record deleted successfully.");
      if (editing?.id === id) setEditing(null);
    } catch (error) {
      setMessage(error.message || "Could not delete the field record.");
    }
  }

  // Search locally by farmer, crop or field note.
  const text = search.toLowerCase();
  const visible = records.filter(
    (record) =>
      record.farmer.toLowerCase().includes(text) ||
      record.crop.toLowerCase().includes(text) ||
      (record.note || "").toLowerCase().includes(text)
  );

  return (
    <>
      <header className="header">
        <span className="logo">K</span>
        <div>
          <h1>Khetora</h1>
          <p>Field observation records · Express + SQLite</p>
        </div>
      </header>

      <main className="layout">
        <RecordForm
          key={editing ? editing.id : "new"}
          editing={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />

        <section>
          <SearchBar value={search} onChange={setSearch} />
          {message && <p className="message" role="status" aria-live="polite">{message}</p>}
          <p className="count">
            {loading ? "Loading records from SQLite..." : `Showing ${visible.length} of ${records.length} records`}
          </p>

          <div className="grid">
            {visible.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onEdit={(selectedRecord) => {
                  setEditing(selectedRecord);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onDelete={handleDelete}
              />
            ))}
          </div>

          {!loading && visible.length === 0 && (
            <p className="empty">{records.length === 0 ? "No field records yet. Add your first observation." : "No matching records found."}</p>
          )}
        </section>
      </main>

      <footer className="footer">Khetora · Field records are stored in the local SQLite database.</footer>
    </>
  );
}

export default App;
