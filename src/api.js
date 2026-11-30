async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error(
      "Cannot reach the Khetora AI backend service (port 3001). Start the Khetora v4 server and try again."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const rawText = await response.text();
  let data = {};
  if (rawText && (contentType.includes("application/json") || rawText.trim().startsWith("{"))) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    if (response.status === 404 && !data.message) {
      throw new Error(
        `Endpoint not found (404) for ${path}. Make sure the updated Khetora AI v4 backend is running on port 3001 (stop any earlier Khetora server process holding port 3001 and restart).`
      );
    }
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

export function getHealth() {
  return request("/health");
}

// Exercise 8 Field Journal CRUD
export function getRecords(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "All") params.set(key, value);
  });
  return request(`/api/items${params.toString() ? `?${params}` : ""}`);
}
export function getRecord(id) { return request(`/api/items/${id}`); }
export function addRecord(record) {
  return request("/api/items", { method: "POST", body: JSON.stringify(record) });
}
export function updateRecord(id, record) {
  return request(`/api/items/${id}`, { method: "PUT", body: JSON.stringify(record) });
}
export function deleteRecord(id) { return request(`/api/items/${id}`, { method: "DELETE" }); }

// Weather & NASA Satellite Soil Wetness
export function searchPlaces(query) {
  return request(`/api/weather/search?q=${encodeURIComponent(query)}`);
}
export function getWeather(latitude, longitude, name) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    name: name || "Selected location"
  });
  return request(`/api/weather?${params}`);
}
export function getNasaSoil(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude)
  });
  return request(`/api/weather/nasa-soil?${params}`);
}

// Government Schemes
export function getSchemes(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== "all") params.set("category", filters.category);
  if (filters.search) params.set("search", filters.search);
  return request(`/api/schemes${params.toString() ? `?${params}` : ""}`);
}

// AI / ML Modules
export function getAiStatus() { return request("/api/ai/status"); }

export function analyzePlantDisease(file, cropHint, language, plantPart = "leaves") {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("crop_hint", cropHint || "");
  formData.append("plant_part", plantPart || "leaves");
  formData.append("language", language || "en");
  return request("/api/ai/disease", { method: "POST", body: formData });
}
export function getDiseaseHistory() { return request("/api/ai/disease/history"); }
export function deleteDiseaseRecord(id) { return request(`/api/ai/disease/history/${id}`, { method: "DELETE" }); }

export function predictIrrigation(payload) {
  return request("/api/ai/irrigation", { method: "POST", body: JSON.stringify(payload) });
}
export function getIrrigationHistory() { return request("/api/ai/irrigation/history"); }

export function getYieldOptions() { return request("/api/ai/yield/options"); }
export function getYieldMetrics() { return request("/api/ai/yield/metrics"); }
export function predictYield(payload) {
  return request("/api/ai/yield", { method: "POST", body: JSON.stringify(payload) });
}
export function getYieldHistory() { return request("/api/ai/yield/history"); }

export function askAssistant(question, language, searchQuery) {
  return request("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question, language, searchQuery })
  });
}
export function getAssistantHistory() { return request("/api/ai/assistant/history"); }
export function clearAssistantHistory() { return request("/api/ai/assistant/history", { method: "DELETE" }); }

// Farm Hub: Crops Knowledge, Dashboard, Preferences, Activities, Expenses, Notifications
export function getCropsCatalog(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== "all") params.set("category", filters.category);
  if (filters.search) params.set("search", filters.search);
  return request(`/api/crops${params.toString() ? `?${params}` : ""}`);
}
export function getPreferences() { return request("/api/preferences"); }
export function savePreferences(prefs) {
  return request("/api/preferences", { method: "PUT", body: JSON.stringify(prefs) });
}
export function getDashboard() { return request("/api/dashboard"); }

export function getActivities() { return request("/api/activities"); }
export function addActivity(item) {
  return request("/api/activities", { method: "POST", body: JSON.stringify(item) });
}
export function toggleActivityStatus(id, status) {
  return request(`/api/activities/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
}
export function deleteActivity(id) { return request(`/api/activities/${id}`, { method: "DELETE" }); }

export function getExpenses() { return request("/api/expenses"); }
export function addExpense(item) {
  return request("/api/expenses", { method: "POST", body: JSON.stringify(item) });
}
export function deleteExpense(id) { return request(`/api/expenses/${id}`, { method: "DELETE" }); }

export function getNotifications() { return request("/api/notifications"); }
export function syncNotifications(advisories = []) {
  return request("/api/notifications/sync", { method: "POST", body: JSON.stringify({ advisories }) });
}
export function markNotificationRead(id) {
  return request(`/api/notifications/${id}/read`, { method: "PATCH" });
}
export function deleteNotification(id) {
  return request(`/api/notifications/${id}`, { method: "DELETE" });
}
