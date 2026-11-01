import { useState, useEffect } from "react";
import RecordForm from "./components/RecordForm.jsx";
import RecordCard from "./components/RecordCard.jsx";
import SearchBar from "./components/SearchBar.jsx";
import { getRecords, addRecord, updateRecord, deleteRecord } from "./api.js";

function App() {
  const [records, setRecords] = useState([]); // all records from db.json
  const [editing, setEditing] = useState(null); // record being edited (null = adding)
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  // READ: load records once when the page opens.
  useEffect(() => {
    getRecords()
      .then(setRecords)
      .catch(() => setMessage("Cannot reach JSON Server. Run: npm start"));
  }, []);

  // CREATE or UPDATE, depending on whether a record is being edited.
  async function handleSave(data) {
    try {
      if (editing) {
        const updated = await updateRecord(editing.id, data);
        setRecords(records.map((r) => (r.id === updated.id ? updated : r)));
        setMessage("Record updated.");
        setEditing(null);
      } else {
        const created = await addRecord(data);
        setRecords([...records, created]);
        setMessage("Record added.");
      }
    } catch {
      setMessage("Something went wrong. Is JSON Server running?");
    }
  }

  // DELETE
  async function handleDelete(id) {
    if (!window.confirm("Delete this record?")) return;
    try {
      await deleteRecord(id);
      setRecords(records.filter((r) => r.id !== id));
      setMessage("Record deleted.");
    } catch {
      setMessage("Could not delete. Is JSON Server running?");
    }
  }

  // Bonus search: filter the records while the user types.
  const text = search.toLowerCase();
  const visible = records.filter(
    (r) =>
      r.farmer.toLowerCase().includes(text) ||
      r.crop.toLowerCase().includes(text) ||
      r.note.toLowerCase().includes(text)
  );

  return (
    <>
      <header className="header">
        <span className="logo">K</span>
        <div>
          <h1>Khetora</h1>
          <p>Field observation records</p>
        </div>
      </header>

      <main className="layout">
        {/* key makes React create a fresh form when we switch between add and edit */}
        <RecordForm
          key={editing ? editing.id : "new"}
          editing={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />

        <section>
          <SearchBar value={search} onChange={setSearch} />
          {message && <p className="message" aria-live="polite">{message}</p>}
          <p className="count">Showing {visible.length} of {records.length} records</p>

          <div className="grid">
            {visible.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onEdit={(r) => { setEditing(r); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                onDelete={handleDelete}
              />
            ))}
          </div>
          {visible.length === 0 && <p className="empty">No records found.</p>}
        </section>
      </main>
    </>
  );
}

export default App;
