import { Router } from "express";
import { all, get, run } from "../db.js";
import { CROPS_CATALOG } from "../data/cropsCatalog.js";
import { CROP_NAMES_I18N } from "../data/multilingualNames.js";

const router = Router();

const SUPPORTED_LANGS = new Set(["en", "hi", "gu", "kn", "ta", "te", "mr", "bn", "ml", "pa"]);
const ACTIVITY_TYPES = new Set(["sowing", "watering", "fertiliser", "pesticide", "pruning", "transplanting", "harvesting", "inspection"]);
const EXPENSE_CATEGORIES = new Set(["seeds", "fertilisers", "pesticides", "labour", "irrigation", "equipment", "other"]);

function validId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isValidDate(dateStr) {
  return typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !Number.isNaN(Date.parse(`${dateStr}T00:00:00`));
}

// Crop & Plant Knowledge Centre
router.get("/crops", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

  const items = CROPS_CATALOG.filter((c) => {
    if (category && category !== "all" && c.category !== category) return false;
    if (search) {
      const hay = `${c.name} ${c.botanicalName} ${c.category} ${c.seasons.join(" ")} ${c.commonDiseases.join(" ")} ${c.commonPests.join(" ")}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  }).map((c) => ({
    ...c,
    localizedNames: CROP_NAMES_I18N[c.id] || { en: c.name }
  }));
  res.json({ crops: items, total: items.length });
});

// Farmer Preferences & Personal Farm Profile
router.get("/preferences", async (_req, res) => {
  try {
    const row = await get("SELECT * FROM farmer_preferences WHERE id = 1");
    if (!row) return res.json({});
    res.json({
      ...row,
      crops: JSON.parse(row.crops_json || "[]"),
      notificationPrefs: JSON.parse(row.notification_prefs_json || "{}")
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load preferences." });
  }
});

router.put("/preferences", async (req, res) => {
  try {
    const existing = await get("SELECT * FROM farmer_preferences WHERE id = 1");
    const body = req.body || {};

    const language = SUPPORTED_LANGS.has(body.language) ? body.language : existing?.language || "en";
    const theme = body.theme === "dark" || body.theme === "light" ? body.theme : existing?.theme || "light";
    const farmName = typeof body.farm_name === "string" ? body.farm_name.trim().slice(0, 80) : existing?.farm_name || "My Khetora Farm";
    const farmerName = typeof body.farmer_name === "string" ? body.farmer_name.trim().slice(0, 80) : existing?.farmer_name || "";
    const locationName = typeof body.location_name === "string" ? body.location_name.trim().slice(0, 120) : existing?.location_name || "";
    const latitude = body.latitude !== undefined && body.latitude !== null && Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : existing?.latitude ?? null;
    const longitude = body.longitude !== undefined && body.longitude !== null && Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : existing?.longitude ?? null;
    const state = typeof body.state === "string" ? body.state.trim().slice(0, 80) : existing?.state || "";
    const district = typeof body.district === "string" ? body.district.trim().slice(0, 80) : existing?.district || "";
    const landArea = body.land_area !== undefined && Number(body.land_area) > 0 ? Number(body.land_area) : existing?.land_area ?? 2.0;
    const areaUnit = body.area_unit === "hectare" || body.area_unit === "acre" ? body.area_unit : existing?.area_unit || "acre";
    const soilType = typeof body.soil_type === "string" ? body.soil_type.trim().slice(0, 40) : existing?.soil_type || "Loamy";
    const cropsJson = Array.isArray(body.crops)
      ? JSON.stringify(body.crops.slice(0, 20).map((c) => String(c).trim()).filter(Boolean))
      : existing?.crops_json || '["Tomato","Wheat"]';
    const notifJson =
      body.notificationPrefs && typeof body.notificationPrefs === "object"
        ? JSON.stringify(body.notificationPrefs)
        : existing?.notification_prefs_json || '{"weather":true,"irrigation":true,"disease":true,"activities":true,"schemes":true}';

    await run(
      `UPDATE farmer_preferences SET
        farm_name = ?, farmer_name = ?, language = ?, theme = ?, location_name = ?,
        latitude = ?, longitude = ?, state = ?, district = ?, land_area = ?, area_unit = ?,
        soil_type = ?, crops_json = ?, notification_prefs_json = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`,
      [farmName, farmerName, language, theme, locationName, latitude, longitude, state, district, landArea, areaUnit, soilType, cropsJson, notifJson]
    );

    const updated = await get("SELECT * FROM farmer_preferences WHERE id = 1");
    res.json({
      ...updated,
      crops: JSON.parse(updated.crops_json || "[]"),
      notificationPrefs: JSON.parse(updated.notification_prefs_json || "{}")
    });
  } catch (err) {
    res.status(500).json({ message: "Could not save preferences." });
  }
});

// Farm Activity Calendar
router.get("/activities", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM farm_activities ORDER BY activity_date ASC, id DESC");
    res.json(rows);
  } catch {
    res.status(500).json({ message: "Could not load farm activities." });
  }
});

router.post("/activities", async (req, res) => {
  const { title, activity_type, crop, activity_date, reminder_enabled, notes } = req.body || {};
  const cleanTitle = typeof title === "string" ? title.trim().slice(0, 120) : "";
  const cleanCrop = typeof crop === "string" ? crop.trim().slice(0, 60) : "";
  const cleanType = ACTIVITY_TYPES.has(activity_type) ? activity_type : "";
  if (!cleanTitle || !cleanCrop || !cleanType || !isValidDate(activity_date)) {
    return res.status(400).json({ message: "Valid title, activity type, crop, and date (YYYY-MM-DD) are required." });
  }
  try {
    const result = await run(
      "INSERT INTO farm_activities (title, activity_type, crop, activity_date, reminder_enabled, notes) VALUES (?, ?, ?, ?, ?, ?)",
      [cleanTitle, cleanType, cleanCrop, activity_date, reminder_enabled ? 1 : 0, typeof notes === "string" ? notes.trim().slice(0, 500) : ""]
    );
    res.status(201).json(await get("SELECT * FROM farm_activities WHERE id = ?", [result.lastID]));
  } catch {
    res.status(500).json({ message: "Could not save activity." });
  }
});

router.patch("/activities/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid activity ID." });
  const status = req.body?.status === "completed" ? "completed" : req.body?.status === "planned" ? "planned" : null;
  if (!status) return res.status(400).json({ message: "Status must be planned or completed." });
  try {
    const result = await run("UPDATE farm_activities SET status = ? WHERE id = ?", [status, id]);
    if (!result.changes) return res.status(404).json({ message: "Activity not found." });
    res.json(await get("SELECT * FROM farm_activities WHERE id = ?", [id]));
  } catch {
    res.status(500).json({ message: "Could not update activity." });
  }
});

router.delete("/activities/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid activity ID." });
  try {
    const result = await run("DELETE FROM farm_activities WHERE id = ?", [id]);
    if (!result.changes) return res.status(404).json({ message: "Activity not found." });
    res.json({ message: "Activity deleted.", id });
  } catch {
    res.status(500).json({ message: "Could not delete activity." });
  }
});

// Agricultural Expense Tracker
router.get("/expenses", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM farm_expenses ORDER BY expense_date DESC, id DESC");
    const total = rows.reduce((acc, r) => acc + Number(r.amount || 0), 0);
    const byCategory = {};
    for (const r of rows) {
      byCategory[r.category] = Number(((byCategory[r.category] || 0) + Number(r.amount || 0)).toFixed(2));
    }
    res.json({ items: rows, total: Number(total.toFixed(2)), byCategory });
  } catch {
    res.status(500).json({ message: "Could not load expenses." });
  }
});

router.post("/expenses", async (req, res) => {
  const { category, crop, amount, expense_date, description } = req.body || {};
  const cleanCat = EXPENSE_CATEGORIES.has(category) ? category : "";
  const numAmount = Number(amount);
  const cleanCrop = typeof crop === "string" && crop.trim() ? crop.trim().slice(0, 60) : "General";
  if (!cleanCat || !Number.isFinite(numAmount) || numAmount <= 0 || !isValidDate(expense_date)) {
    return res.status(400).json({ message: "Valid category, positive amount, and date are required." });
  }
  try {
    const result = await run(
      "INSERT INTO farm_expenses (category, crop, amount, expense_date, description) VALUES (?, ?, ?, ?, ?)",
      [cleanCat, cleanCrop, Number(numAmount.toFixed(2)), expense_date, typeof description === "string" ? description.trim().slice(0, 300) : ""]
    );
    res.status(201).json(await get("SELECT * FROM farm_expenses WHERE id = ?", [result.lastID]));
  } catch {
    res.status(500).json({ message: "Could not save expense." });
  }
});

router.delete("/expenses/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid expense ID." });
  try {
    const result = await run("DELETE FROM farm_expenses WHERE id = ?", [id]);
    if (!result.changes) return res.status(404).json({ message: "Expense not found." });
    res.json({ message: "Expense deleted.", id });
  } catch {
    res.status(500).json({ message: "Could not delete expense." });
  }
});

// Smart Agricultural Notifications
router.get("/notifications", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM smart_notifications ORDER BY is_read ASC, id DESC LIMIT 40");
    res.json({ items: rows, unreadCount: rows.filter((r) => !r.is_read).length });
  } catch {
    res.status(500).json({ message: "Could not load notifications." });
  }
});

router.post("/notifications/sync", async (req, res) => {
  try {
    const prefsRow = await get("SELECT notification_prefs_json FROM farmer_preferences WHERE id = 1");
    const prefs = JSON.parse(prefsRow?.notification_prefs_json || "{}");
    const today = new Date().toISOString().slice(0, 10);

    // 1. Check dry field records
    if (prefs.irrigation !== false) {
      const dryRecords = await all("SELECT id, crop, moisture, date FROM field_records WHERE soil = 'Dry' OR moisture <= 35 ORDER BY id DESC LIMIT 2");
      for (const rec of dryRecords) {
        await run(
          "INSERT OR IGNORE INTO smart_notifications (type, severity, title, message, source, unique_key) VALUES (?, ?, ?, ?, ?, ?)",
          [
            "irrigation",
            "caution",
            `IRRIGATION_REMINDER:${rec.crop}`,
            `Recent field observation #${rec.id} recorded ${rec.moisture}% moisture on ${rec.date}. Run Smart Irrigation Advisor to check current need.`,
            "Field Journal",
            `dry-rec-${rec.id}`
          ]
        );
      }
    }

    // 2. Check upcoming / today planned farm activities
    if (prefs.activities !== false) {
      const upcoming = await all(
        "SELECT id, title, crop, activity_date FROM farm_activities WHERE status = 'planned' AND activity_date <= date('now', '+2 days') ORDER BY activity_date ASC LIMIT 3"
      );
      for (const act of upcoming) {
        await run(
          "INSERT OR IGNORE INTO smart_notifications (type, severity, title, message, source, unique_key) VALUES (?, ?, ?, ?, ?, ?)",
          [
            "activities",
            act.activity_date <= today ? "warning" : "info",
            `ACTIVITY_DUE:${act.crop}`,
            `${act.title} scheduled for ${act.activity_date}`,
            "Farm Calendar",
            `act-${act.id}-${act.activity_date}`
          ]
        );
      }
    }

    // 3. Weather advisories pushed by client when weather loads
    const advisories = Array.isArray(req.body?.advisories) ? req.body.advisories : [];
    if (prefs.weather !== false) {
      for (const adv of advisories) {
        if (!adv?.code || adv.code === "GOOD_SPRAY_WINDOW") continue;
        await run(
          "INSERT OR IGNORE INTO smart_notifications (type, severity, title, message, source, unique_key) VALUES (?, ?, ?, ?, ?, ?)",
          [
            adv.category === "disease_risk" ? "disease" : "weather",
            adv.severity || "caution",
            `WEATHER_ADVISORY:${adv.code}`,
            `Observed forecast metric: ${adv.metricValue || ""}`,
            "Open-Meteo",
            `wx-${adv.code}-${today}`
          ]
        );
      }
    }

    const rows = await all("SELECT * FROM smart_notifications ORDER BY is_read ASC, id DESC LIMIT 40");
    res.json({ items: rows, unreadCount: rows.filter((r) => !r.is_read).length });
  } catch (err) {
    res.status(500).json({ message: "Could not sync notifications." });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid notification ID." });
  try {
    await run("UPDATE smart_notifications SET is_read = 1 WHERE id = ?", [id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not update notification." });
  }
});

router.delete("/notifications/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid notification ID." });
  try {
    await run("DELETE FROM smart_notifications WHERE id = ?", [id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not delete notification." });
  }
});

// Aggregated Personal Farm Dashboard
router.get("/dashboard", async (_req, res) => {
  try {
    const prefs = await get("SELECT * FROM farmer_preferences WHERE id = 1");
    const records = await all("SELECT * FROM field_records ORDER BY date DESC, id DESC LIMIT 5");
    const diagnoses = await all("SELECT id, crop_hint, identified_plant, condition_name, confidence, severity, mode, created_at FROM diagnosis_history ORDER BY id DESC LIMIT 4");
    const irrigations = await all("SELECT id, crop, soil_type, growth_stage, estimated_moisture, priority_code, created_at FROM irrigation_history ORDER BY id DESC LIMIT 4");
    const yields = await all("SELECT id, crop, state, district, estimated_production_tonnes, yield_per_hectare, created_at FROM yield_history ORDER BY id DESC LIMIT 4");
    const activities = await all("SELECT * FROM farm_activities WHERE status = 'planned' ORDER BY activity_date ASC LIMIT 5");
    const expenseRow = await get("SELECT COALESCE(SUM(amount), 0) AS total FROM farm_expenses");
    const unreadRow = await get("SELECT COUNT(*) AS total FROM smart_notifications WHERE is_read = 0");

    res.json({
      preferences: prefs
        ? {
            ...prefs,
            crops: JSON.parse(prefs.crops_json || "[]"),
            notificationPrefs: JSON.parse(prefs.notification_prefs_json || "{}")
          }
        : null,
      recentRecords: records,
      recentDiagnoses: diagnoses,
      recentIrrigations: irrigations,
      recentYields: yields,
      upcomingActivities: activities,
      totalExpenses: Number((expenseRow?.total || 0).toFixed(2)),
      unreadNotifications: unreadRow?.total || 0
    });
  } catch {
    res.status(500).json({ message: "Could not load farm dashboard." });
  }
});

export default router;
