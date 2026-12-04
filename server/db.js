import sqlite3 from "sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const databasePath =
  process.env.DB_PATH || path.join(here, "khetora.db");

const sqlite = sqlite3.verbose();
export const db = new sqlite.Database(databasePath, (error) => {
  if (error) {
    console.error("Could not connect to SQLite:", error.message);
    process.exit(1);
  }
  console.log("Connected to SQLite database.");
});

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) reject(error);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => (error ? reject(error) : resolve(row)));
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => (error ? reject(error) : resolve(rows)));
  });
}

const sampleRecords = [
  ["Ramesh Patel", "Tomato", "Medium", 58, "2026-10-28", "Leaves look healthy near the north plot."],
  ["Sunita Devi", "Rice", "Wet", 84, "2026-10-29", "Water level is good; check drainage after rain."],
  ["Mahesh Gowda", "Wheat", "Dry", 30, "2026-10-30", "Soil is dry; review the next watering cycle."]
];

export async function initDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS field_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer TEXT NOT NULL,
      crop TEXT NOT NULL,
      soil TEXT NOT NULL CHECK (soil IN ('Dry', 'Medium', 'Wet')),
      moisture INTEGER NOT NULL CHECK (moisture >= 0 AND moisture <= 100),
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const row = await get("SELECT COUNT(*) AS total FROM field_records");
  if (row.total === 0) {
    for (const record of sampleRecords) {
      await run(
        "INSERT INTO field_records (farmer, crop, soil, moisture, date, note) VALUES (?, ?, ?, ?, ?, ?)",
        record
      );
    }
    console.log("Sample Khetora field records added.");
  } else {
    console.log(`Loaded ${row.total} existing field records.`);
  }

  await run(`
    CREATE TABLE IF NOT EXISTS farmer_preferences (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      farm_name TEXT DEFAULT 'My Khetora Farm',
      farmer_name TEXT DEFAULT '',
      language TEXT DEFAULT 'en',
      theme TEXT DEFAULT 'light',
      location_name TEXT DEFAULT '',
      latitude REAL,
      longitude REAL,
      state TEXT DEFAULT '',
      district TEXT DEFAULT '',
      land_area REAL DEFAULT 2.0,
      area_unit TEXT DEFAULT 'acre',
      soil_type TEXT DEFAULT 'Loamy',
      crops_json TEXT DEFAULT '["Tomato","Wheat"]',
      notification_prefs_json TEXT DEFAULT '{"weather":true,"irrigation":true,"disease":true,"activities":true,"schemes":true}',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await run("INSERT OR IGNORE INTO farmer_preferences (id, language, theme) VALUES (1, 'en', 'light')");

  await run(`
    CREATE TABLE IF NOT EXISTS diagnosis_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_hint TEXT DEFAULT '',
      identified_plant TEXT DEFAULT '',
      condition_name TEXT DEFAULT '',
      category TEXT DEFAULT '',
      confidence REAL,
      severity TEXT DEFAULT 'uncertain',
      mode TEXT DEFAULT '',
      language TEXT DEFAULT 'en',
      summary_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS irrigation_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop TEXT NOT NULL,
      soil_type TEXT NOT NULL,
      growth_stage TEXT NOT NULL,
      area REAL,
      area_unit TEXT DEFAULT 'acre',
      location_name TEXT DEFAULT '',
      latitude REAL,
      longitude REAL,
      estimated_moisture REAL,
      priority_code TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS yield_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      season TEXT NOT NULL,
      area REAL NOT NULL,
      area_unit TEXT DEFAULT 'acre',
      soil_type TEXT DEFAULT '',
      irrigation_method TEXT DEFAULT '',
      estimated_production_tonnes REAL,
      yield_per_hectare REAL,
      result_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS farm_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      crop TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'completed')),
      reminder_enabled INTEGER DEFAULT 1,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS farm_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      crop TEXT DEFAULT 'General',
      amount REAL NOT NULL CHECK (amount >= 0),
      expense_date TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS assistant_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT DEFAULT 'default',
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      language TEXT DEFAULT 'en',
      message TEXT NOT NULL,
      sources_json TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS smart_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      severity TEXT DEFAULT 'info',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      source TEXT DEFAULT 'Khetora',
      is_read INTEGER DEFAULT 0,
      unique_key TEXT UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
}
