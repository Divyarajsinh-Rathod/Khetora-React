// All communication with the Khetora Express + SQLite API is kept here.
const API_URL = "http://localhost:3001";
const headers = { "Content-Type": "application/json" };

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "The server could not complete the request.");
  }

  return data;
}

// READ - GET all records from SQLite.
export function getRecords() {
  return request("/records");
}

// CREATE - POST a new field record.
export function addRecord(record) {
  return request("/records", {
    method: "POST",
    headers,
    body: JSON.stringify(record),
  });
}

// UPDATE - PUT changes to an existing field record.
export function updateRecord(id, record) {
  return request(`/records/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(record),
  });
}

// DELETE - remove a field record from SQLite.
export function deleteRecord(id) {
  return request(`/records/${id}`, { method: "DELETE" });
}
