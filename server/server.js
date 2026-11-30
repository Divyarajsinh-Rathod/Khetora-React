import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { all, databasePath, db, get, initDatabase, run } from "./db.js";
import weatherRouter from "./routes/weather.js";
import schemesRouter from "./routes/schemes.js";
import farmRouter from "./routes/farm.js";
import aiRouter from "./routes/ai.js";

const app = express();
const PORT = Number(process.env.PORT || 3001);
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8001";
const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, "..");
let mlChild = null;

function resolvePythonExecutable() {
  const candidates = [
    process.env.PYTHON_BIN,
    path.join(rootDir, "ml", ".venv", "bin", "python"),
    "/usr/local/bin/python3",
    "/opt/homebrew/bin/python3",
    "python3"
  ].filter(Boolean);

  for (const bin of candidates) {
    if (bin.startsWith("/") && !fs.existsSync(bin)) continue;
    const probe = spawnSync(bin, ["-c", "import starlette, uvicorn, sklearn, cv2"], { timeout: 4000 });
    if (probe.status === 0) return bin;
  }
  return null;
}

async function ensureMlService() {
  if (process.env.DISABLE_AUTO_ML === "1") return;
  try {
    const check = await fetch(`${ML_SERVICE_URL}/health`, { signal: AbortSignal.timeout(1500) });
    if (check.ok) {
      console.log(`Connected to existing Python ML Engine at ${ML_SERVICE_URL}`);
      return;
    }
  } catch {
    // Not running yet — spawn automatically below
  }

  const mlDir = path.join(rootDir, "ml");
  const mlScript = path.join(mlDir, "app.py");
  if (!fs.existsSync(mlScript)) return;

  const pythonBin = resolvePythonExecutable();
  if (!pythonBin) {
    console.warn("Python ML dependencies not found on PATH; start ml/app.py manually on port 8001.");
    return;
  }

  const parsedPort = new URL(ML_SERVICE_URL).port || "8001";
  mlChild = spawn(pythonBin, [mlScript], {
    cwd: mlDir,
    env: { ...process.env, ML_PORT: parsedPort },
    stdio: ["ignore", "pipe", "pipe"]
  });

  mlChild.stdout?.on("data", (chunk) => {
    const line = chunk.toString().trim();
    if (line) console.log(`[ML] ${line}`);
  });
  mlChild.stderr?.on("data", (chunk) => {
    const line = chunk.toString().trim();
    if (line) console.log(`[ML] ${line}`);
  });
  mlChild.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.warn(`[ML] Python ML process exited with code ${code}`);
    }
    mlChild = null;
  });

  // Wait briefly for ML service readiness
  for (let i = 0; i < 20; i += 1) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const ok = await fetch(`${ML_SERVICE_URL}/health`, { signal: AbortSignal.timeout(1000) });
      if (ok.ok) {
        console.log(`Khetora ML Engine auto-started on ${ML_SERVICE_URL}`);
        return;
      }
    } catch {
      // keep waiting
    }
  }
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(cors({ origin: true }));
app.use(express.json({ limit: "4mb" }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests right now. Please wait a moment and try again." }
});
app.use("/api/", apiLimiter);

const allowedSoils = ["Dry", "Medium", "Wet"];

function validateRecord(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return "Please provide field record details.";
  }
  const farmer = typeof input.farmer === "string" ? input.farmer.trim() : "";
  const crop = typeof input.crop === "string" ? input.crop.trim() : "";
  const soil = typeof input.soil === "string" ? input.soil : "";
  const moisture = Number(input.moisture);
  const date = typeof input.date === "string" ? input.date : "";
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (!farmer) return "Farmer name is required.";
  if (farmer.length > 80) return "Farmer name must be 80 characters or fewer.";
  if (!crop) return "Crop name is required.";
  if (crop.length > 60) return "Crop name must be 60 characters or fewer.";
  if (!allowedSoils.includes(soil)) return "Soil condition must be Dry, Medium or Wet.";
  if (!Number.isInteger(moisture) || moisture < 0 || moisture > 100) {
    return "Soil moisture must be a whole number between 0 and 100.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00`))) {
    return "Please enter a valid observation date.";
  }
  if (note.length > 1000) return "Field note must be 1,000 characters or fewer.";
  return { farmer, crop, soil, moisture, date, note };
}

function validId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", database: "SQLite", application: "Khetora", version: "4.0.0" });
});

// Exercise-8 endpoint: list records and filter on the server using query parameters.
async function listRecords(req, res) {
  try {
    const conditions = [];
    const params = [];
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const soil = typeof req.query.soil === "string" ? req.query.soil.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (category && category.toLowerCase() !== "all") {
      conditions.push("LOWER(crop) = LOWER(?)");
      params.push(category);
    }
    if (soil && soil.toLowerCase() !== "all") {
      conditions.push("LOWER(soil) = LOWER(?)");
      params.push(soil);
    }
    if (search) {
      conditions.push(
        "(LOWER(farmer) LIKE LOWER(?) OR LOWER(crop) LIKE LOWER(?) OR LOWER(soil) LIKE LOWER(?) OR LOWER(note) LIKE LOWER(?))"
      );
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await all(
      `SELECT id, farmer, crop, soil, moisture, date, note, created_at, updated_at
       FROM field_records ${where} ORDER BY date DESC, id DESC`,
      params
    );
    res.json(rows);
  } catch (error) {
    console.error("List records error:", error.message);
    res.status(500).json({ message: "Could not load field records." });
  }
}
app.get("/api/items", listRecords);
app.get("/records", listRecords);

async function getRecord(req, res) {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid record ID." });
  try {
    const row = await get("SELECT * FROM field_records WHERE id = ?", [id]);
    if (!row) return res.status(404).json({ message: "Field record not found." });
    res.json(row);
  } catch (error) {
    console.error("Get record error:", error.message);
    res.status(500).json({ message: "Could not load this field record." });
  }
}
app.get("/api/items/:id", getRecord);

async function createRecord(req, res) {
  const data = validateRecord(req.body);
  if (typeof data === "string") return res.status(400).json({ message: data });
  try {
    const result = await run(
      `INSERT INTO field_records (farmer, crop, soil, moisture, date, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.farmer, data.crop, data.soil, data.moisture, data.date, data.note]
    );
    const created = await get("SELECT * FROM field_records WHERE id = ?", [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    console.error("Create record error:", error.message);
    res.status(500).json({ message: "Could not save the field record." });
  }
}
app.post("/api/items", createRecord);
app.post("/records", createRecord);

async function updateRecord(req, res) {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid record ID." });
  const data = validateRecord(req.body);
  if (typeof data === "string") return res.status(400).json({ message: data });
  try {
    const result = await run(
      `UPDATE field_records SET farmer = ?, crop = ?, soil = ?, moisture = ?, date = ?, note = ?,
       updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [data.farmer, data.crop, data.soil, data.moisture, data.date, data.note, id]
    );
    if (!result.changes) return res.status(404).json({ message: "Field record not found." });
    res.json(await get("SELECT * FROM field_records WHERE id = ?", [id]));
  } catch (error) {
    console.error("Update record error:", error.message);
    res.status(500).json({ message: "Could not update the field record." });
  }
}
app.put("/api/items/:id", updateRecord);
app.put("/records/:id", updateRecord);

async function deleteRecord(req, res) {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid record ID." });
  try {
    const result = await run("DELETE FROM field_records WHERE id = ?", [id]);
    if (!result.changes) return res.status(404).json({ message: "Field record not found." });
    res.json({ message: "Field record deleted successfully.", id });
  } catch (error) {
    console.error("Delete record error:", error.message);
    res.status(500).json({ message: "Could not delete the field record." });
  }
}
app.delete("/api/items/:id", deleteRecord);
app.delete("/records/:id", deleteRecord);

// Khetora AI Upgraded API Routers
app.use("/api/weather", weatherRouter);
app.use("/api/schemes", schemesRouter);
app.use("/api/ai", aiRouter);
app.use("/api", farmRouter);

// Clean JSON 404 handler for unknown API routes
app.use((req, res) => {
  res.status(404).json({ message: `Endpoint not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "Image file is too large. Maximum allowed size is 8 MB." });
  }
  console.error("Unexpected API error:", error?.message || error);
  res.status(500).json({ message: "An unexpected server error occurred." });
});

async function start() {
  await initDatabase();
  await ensureMlService();
  const server = app.listen(PORT, () => {
    console.log(`Khetora AI API v4.0.0 running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`SQLite database: ${databasePath}`);
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use by another process (possibly an older Khetora backend). Stop it first or set PORT=3002.`
      );
      process.exit(1);
    }
    throw err;
  });
}

start().catch((error) => {
  console.error("Could not start Khetora API:", error.message);
  process.exit(1);
});

function shutdown() {
  if (mlChild) {
    mlChild.kill("SIGTERM");
    mlChild = null;
  }
  db.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
