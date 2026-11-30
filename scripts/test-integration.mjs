import assert from "node:assert/strict";
import zlib from "node:zlib";

// Node's zlib.crc32 was added after the project's supported Node 20 baseline.
// Keep the generated PNG fixture portable across every supported Node version.
const CRC32_TABLE = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return crc >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function makeLeafPng(width = 96, height = 96) {
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y += 1) {
    const off = y * rowSize;
    raw[off] = 0;
    for (let x = 0; x < width; x += 1) {
      const px = off + 1 + x * 3;
      const inSpot = Math.hypot(x - 48, y - 48) < 16 || Math.hypot(x - 28, y - 32) < 9;
      if (inSpot) {
        // Brown/yellow lesion spot on green foliage
        raw[px] = 145;
        raw[px + 1] = 85;
        raw[px + 2] = 35;
      } else {
        // Textured foliage green
        raw[px] = 42 + ((x + y) % 10);
        raw[px + 1] = 138 + ((x * 2) % 16);
        raw[px + 2] = 48;
      }
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const crcBuf = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(crcBuf), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

const BASE = process.env.KHETORA_API_URL || "http://127.0.0.1:3001";

async function jsonReq(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function main() {
  console.log("1. Testing GET /health...");
  const h = await jsonReq("/health");
  assert.equal(h.status, 200);
  assert.equal(h.data.status, "ok");
  assert.equal(h.data.database, "SQLite");

  console.log("2. Testing Exercise 8 CRUD (/api/items)...");
  const list0 = await jsonReq("/api/items");
  assert.equal(list0.status, 200);
  assert.ok(list0.data.length >= 3);

  const one = await jsonReq("/api/items/1");
  assert.equal(one.status, 200);
  assert.equal(one.data.id, 1);

  const filtered = await jsonReq("/api/items?category=Tomato");
  assert.equal(filtered.status, 200);
  assert.ok(filtered.data.every((r) => r.crop.toLowerCase() === "tomato"));

  const badCreate = await jsonReq("/api/items", {
    method: "POST",
    body: JSON.stringify({ farmer: "", crop: "Chilli", soil: "Unknown", moisture: 150, date: "2026-11-30" })
  });
  assert.equal(badCreate.status, 400);

  const created = await jsonReq("/api/items", {
    method: "POST",
    body: JSON.stringify({
      farmer: "Integration Tester",
      crop: "Chilli",
      soil: "Medium",
      moisture: 55,
      date: "2026-11-30",
      note: "Automated check"
    })
  });
  assert.equal(created.status, 201);
  const newId = created.data.id;

  const updated = await jsonReq(`/api/items/${newId}`, {
    method: "PUT",
    body: JSON.stringify({
      farmer: "Integration Tester Updated",
      crop: "Chilli",
      soil: "Wet",
      moisture: 70,
      date: "2026-11-30",
      note: "Updated check"
    })
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.moisture, 70);

  const deleted = await jsonReq(`/api/items/${newId}`, { method: "DELETE" });
  assert.equal(deleted.status, 200);

  console.log("3. Testing AI Status (/api/ai/status)...");
  const aiStatus = await jsonReq("/api/ai/status");
  assert.equal(aiStatus.status, 200);
  assert.equal(aiStatus.data.mlOnline, true);

  console.log("4. Testing Weather & Open-Meteo Soil Moisture (/api/weather)...");
  const places = await jsonReq("/api/weather/search?q=Anand");
  assert.equal(places.status, 200);
  assert.ok(Array.isArray(places.data) && places.data.length > 0);

  const wx = await jsonReq("/api/weather?latitude=22.5645&longitude=72.9289&name=Anand");
  assert.equal(wx.status, 200);
  assert.equal(wx.data.provider, "Open-Meteo");
  assert.equal(wx.data.soilMoisture.isPhysicalSensor, false);
  assert.ok(Array.isArray(wx.data.daily.time) && wx.data.daily.time.length === 7);
  assert.ok(Array.isArray(wx.data.hourly.time) && wx.data.hourly.time.length > 0);

  console.log("5. Testing NASA POWER / SMAP (/api/weather/nasa-soil)...");
  const nasa = await jsonReq("/api/weather/nasa-soil?latitude=22.5645&longitude=72.9289");
  assert.equal(nasa.status, 200);
  console.log("   NASA POWER available:", nasa.data.power?.available, "SMAP CMR:", Boolean(nasa.data.smapCmr));

  console.log("6. Testing Smart Irrigation Advisor (/api/ai/irrigation)...");
  const irr = await jsonReq("/api/ai/irrigation", {
    method: "POST",
    body: JSON.stringify({
      crop: "Tomato",
      soil_type: "Loamy",
      growth_stage: "mid",
      latitude: 22.5645,
      longitude: 72.9289,
      location_name: "Anand, Gujarat",
      area: 2,
      area_unit: "acre"
    })
  });
  assert.equal(irr.status, 200);
  assert.equal(irr.data.ok, true);
  assert.equal(irr.data.measurements_vs_estimates.physical_sensor_reading, null);

  console.log("7. Testing Yield Predictor (/api/ai/yield/options & /api/ai/yield)...");
  const yOpts = await jsonReq("/api/ai/yield/options");
  assert.equal(yOpts.status, 200);
  assert.ok(yOpts.data.states.includes("Gujarat"));

  const yPred = await jsonReq("/api/ai/yield", {
    method: "POST",
    body: JSON.stringify({
      crop: "Wheat",
      state: "Gujarat",
      district: "ANAND",
      season: "Rabi",
      area: 2,
      area_unit: "acre",
      sowing_date: "2026-11-15"
    })
  });
  assert.equal(yPred.status, 200);
  assert.equal(yPred.data.supported, true);
  assert.ok(yPred.data.estimated_production_tonnes.estimate > 0);

  const yBad = await jsonReq("/api/ai/yield", {
    method: "POST",
    body: JSON.stringify({
      crop: "Apple",
      state: "Gujarat",
      district: "ANAND",
      season: "Rabi",
      area: 1,
      area_unit: "acre"
    })
  });
  assert.equal(yBad.status, 200);
  assert.equal(yBad.data.supported, false);

  console.log("8. Testing Plant Disease Doctor (/api/ai/disease with Tomato crop_hint)...");
  const invalidForm = new FormData();
  invalidForm.append("image", new Blob(["not an image"], { type: "text/plain" }), "fake.jpg");
  const badImg = await fetch(`${BASE}/api/ai/disease`, { method: "POST", body: invalidForm });
  assert.equal(badImg.status, 400);

  const leafPng = makeLeafPng();
  const validForm = new FormData();
  validForm.append("crop_hint", "Tomato");
  validForm.append("plant_part", "leaves");
  validForm.append("language", "en");
  validForm.append("image", new Blob([leafPng], { type: "image/png" }), "tomato_leaf.png");
  const disOk = await fetch(`${BASE}/api/ai/disease`, { method: "POST", body: validForm });
  const disData = await disOk.json();
  assert.equal(disOk.status, 200);
  assert.equal(disData.ok, true);
  assert.notEqual(disData.mode, "prototype_opencv_screening");
  assert.ok(disData.conditionName && disData.conditionName.includes("Tomato"));
  assert.ok(Array.isArray(disData.recommendedTreatment) && disData.recommendedTreatment.length >= 3);
  assert.ok(Array.isArray(disData.possibleCauses) && disData.possibleCauses.length >= 2);
  console.log("   Disease diagnosis (en):", disData.mode, "->", disData.conditionName);

  // Verify Hindi & Gujarati Plant Doctor return pure localized diagnoses cleanly
  const hiForm = new FormData();
  hiForm.append("crop_hint", "Tomato");
  hiForm.append("plant_part", "leaves");
  hiForm.append("language", "hi");
  hiForm.append("image", new Blob([leafPng], { type: "image/png" }), "tomato_hi.png");
  const disHi = await (await fetch(`${BASE}/api/ai/disease`, { method: "POST", body: hiForm })).json();
  assert.equal(disHi.ok, true);
  assert.ok(/[\u0900-\u097F]/.test(disHi.conditionName), "Expected Hindi conditionName");
  assert.ok(!/Inspect 5-10|Chlorophyll coverage/i.test(disHi.recommendedTreatment.join(" ")), "Must not leak English treatment into Hindi");

  const guForm = new FormData();
  guForm.append("crop_hint", "Tomato");
  guForm.append("plant_part", "leaves");
  guForm.append("language", "gu");
  guForm.append("image", new Blob([leafPng], { type: "image/png" }), "tomato_gu.png");
  const disGu = await (await fetch(`${BASE}/api/ai/disease`, { method: "POST", body: guForm })).json();
  assert.equal(disGu.ok, true);
  assert.ok(/[\u0A80-\u0AFF]/.test(disGu.conditionName), "Expected Gujarati conditionName");
  assert.ok(!/Inspect 5-10|Never guess chemical/i.test(disGu.pesticideSafetyPrecautions), "Must not leak English safety text into Gujarati");

  console.log("9. Testing AI Assistant RAG + Pure Localized Answers (/api/ai/assistant)...");
  const assist = await jsonReq("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question: "Why are my tomato leaves turning yellow?", language: "en", searchQuery: "tomato yellow leaves" })
  });
  assert.equal(assist.status, 200);
  assert.equal(assist.data.ok, true);
  assert.ok(typeof assist.data.answer === "string" && assist.data.answer.length > 80);
  assert.ok(!assist.data.answer.includes("LLM_NOT_CONFIGURED"));
  assert.ok(assist.data.sources.length > 0);
  assert.ok(Array.isArray(assist.data.ragDocuments) && assist.data.ragDocuments.length > 0);

  const assistHi = await jsonReq("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question: "टमाटर के पत्ते पीले क्यों हो रहे हैं?", language: "hi" })
  });
  assert.equal(assistHi.status, 200);
  assert.equal(assistHi.data.ok, true);
  assert.ok(/[\u0900-\u097F]/.test(assistHi.data.answer));
  assert.ok(!/Yellowing tomato leaves can come from/i.test(assistHi.data.answer), "Must not output English body paragraph in Hindi mode");
  assert.ok(Array.isArray(assistHi.data.ragDocuments) && assistHi.data.ragDocuments.length > 0);

  const assistGu = await jsonReq("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question: "મારા ટમેટાના પાન કેમ પીળા થાય છે?", language: "gu" })
  });
  assert.equal(assistGu.status, 200);
  assert.equal(assistGu.data.ok, true);
  assert.ok(/[\u0A80-\u0AFF]/.test(assistGu.data.answer));
  assert.ok(!/Yellowing tomato leaves can come from/i.test(assistGu.data.answer), "Must not output English body paragraph in Gujarati mode");
  assert.ok(Array.isArray(assistGu.data.ragDocuments) && assistGu.data.ragDocuments.length > 0);

  const assistTa = await jsonReq("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question: "When should I irrigate wheat crop?", language: "ta", searchQuery: "wheat irrigation" })
  });
  assert.equal(assistTa.status, 200);
  assert.ok(/[\u0B80-\u0BFF]/.test(assistTa.data.answer), "Expected Tamil answer when language=ta");
  assert.ok(!/If irrigation water is limited/i.test(assistTa.data.answer), "Must not output English body paragraph in Tamil mode");

  const assistGeneral = await jsonReq("/api/ai/assistant", {
    method: "POST",
    body: JSON.stringify({ question: "How to cure late blight in potato and apply for PM-KISAN?", language: "en" })
  });
  assert.equal(assistGeneral.status, 200);
  assert.ok(typeof assistGeneral.data.answer === "string" && assistGeneral.data.answer.includes("Potato") && assistGeneral.data.answer.includes("pmkisan.gov.in"));

  const hist = await jsonReq("/api/ai/assistant/history?limit=12");
  assert.equal(hist.status, 200);
  const botWithAnswer = hist.data.find((m) => m.role === "assistant" && typeof m.message === "string" && !m.message.startsWith("LLM_NOT_CONFIGURED:") && Array.isArray(m.ragDocuments) && m.ragDocuments.length > 0);
  assert.ok(botWithAnswer, "Expected assistant history to store crisp synthesized text and ragDocuments");

  const notFoundRes = await jsonReq("/api/unknown-route-check");
  assert.equal(notFoundRes.status, 404);
  assert.ok(typeof notFoundRes.data.message === "string" && notFoundRes.data.message.includes("Endpoint not found"));

  console.log("10. Testing Schemes, Crops Catalog, Preferences, Calendar, Expenses, Dashboard...");
  const sch = await jsonReq("/api/schemes");
  assert.equal(sch.status, 200);
  assert.ok(sch.data.schemes.length >= 10);
  console.log("    PIB live feed status:", sch.data.liveFeedStatus, "items:", sch.data.liveUpdates?.length || 0);

  const cropsRes = await jsonReq("/api/crops");
  assert.equal(cropsRes.status, 200);
  assert.ok(cropsRes.data.crops.length >= 35);

  const act = await jsonReq("/api/activities", {
    method: "POST",
    body: JSON.stringify({ title: "Test Task", activity_type: "watering", crop: "Tomato", activity_date: "2026-12-01" })
  });
  assert.equal(act.status, 201);
  await jsonReq(`/api/activities/${act.data.id}`, { method: "DELETE" });

  const exp = await jsonReq("/api/expenses", {
    method: "POST",
    body: JSON.stringify({ category: "seeds", crop: "Tomato", amount: 500, expense_date: "2026-11-30", description: "Test" })
  });
  assert.equal(exp.status, 201);
  await jsonReq(`/api/expenses/${exp.data.id}`, { method: "DELETE" });

  const dash = await jsonReq("/api/dashboard");
  assert.equal(dash.status, 200);

  console.log("ALL INTEGRATION CHECKS PASSED!");
}

main().catch((err) => {
  console.error("INTEGRATION CHECK FAILED:", err);
  process.exit(1);
});
