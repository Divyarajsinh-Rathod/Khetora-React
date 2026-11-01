// All communication with JSON Server (REST API) is kept in this one file.
const URL = "http://localhost:3001/records";
const headers = { "Content-Type": "application/json" };

// READ - GET all records
export async function getRecords() {
  const res = await fetch(URL);
  if (!res.ok) throw new Error("Could not load records");
  return res.json();
}

// CREATE - POST a new record
export async function addRecord(record) {
  const res = await fetch(URL, { method: "POST", headers, body: JSON.stringify(record) });
  if (!res.ok) throw new Error("Could not add record");
  return res.json();
}

// UPDATE - PUT changes to an existing record
export async function updateRecord(id, record) {
  const res = await fetch(`${URL}/${id}`, { method: "PUT", headers, body: JSON.stringify(record) });
  if (!res.ok) throw new Error("Could not update record");
  return res.json();
}

// DELETE - remove a record
export async function deleteRecord(id) {
  const res = await fetch(`${URL}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Could not delete record");
}
