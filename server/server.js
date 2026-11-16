// Khetora backend: Express handles API requests and SQLite stores field records.
import express from "express";
import cors from "cors";
import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = 3001;
const currentFolder = path.dirname(fileURLToPath(import.meta.url));
const databasePath = path.join(currentFolder, "khetora.db");

// Connect to the local SQLite database file.
const db = new sqlite3.Database(databasePath, (error) => {
  if (error) {
    console.error("Could not connect to SQLite:", error.message);
    process.exit(1);
  }
  console.log("Connected to SQLite database.");
});

app.use(cors());
app.use(express.json());

// Keep the allowed values consistent with the Khetora form.
const allowedCrops = ["Tomato", "Rice", "Chilli", "Wheat"];
const allowedSoils = ["Dry", "Medium", "Wet"];

// Check form data before inserting or updating a record.
function validateRecord(record) {
  if (!record || typeof record !== "object") {
    return "Please provide field record details.";
  }

  const farmer = typeof record.farmer === "string" ? record.farmer.trim() : "";
  const crop = typeof record.crop === "string" ? record.crop : "";
  const soil = typeof record.soil === "string" ? record.soil : "";
  const moisture = Number(record.moisture);
  const date = typeof record.date === "string" ? record.date : "";
  const note = typeof record.note === "string" ? record.note.trim() : "";

  if (!farmer) return "Farmer name is required.";
  if (!allowedCrops.includes(crop)) return "Please select a valid crop.";
  if (!allowedSoils.includes(soil)) return "Please select a valid soil condition.";
  if (!Number.isInteger(moisture) || moisture < 0 || moisture > 100) {
    return "Soil moisture must be a whole number between 0 and 100.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Please enter a valid date.";

  return { farmer, crop, soil, moisture, date, note };
}

// Simple endpoint to check whether the backend is running.
app.get("/health", (req, res) => {
  res.json({ status: "ok", database: "SQLite", application: "Khetora" });
});

// READ: return all field observation records.
app.get("/records", (req, res) => {
  db.all(
    `SELECT id, farmer, crop, soil, moisture, date, note
     FROM field_records
     ORDER BY id DESC`,
    [],
    (error, rows) => {
      if (error) {
        console.error("Read error:", error.message);
        return res.status(500).json({ message: "Could not load field records." });
      }
      res.json(rows);
    }
  );
});

// CREATE: save a new field observation.
app.post("/records", (req, res) => {
  const data = validateRecord(req.body);
  if (typeof data === "string") {
    return res.status(400).json({ message: data });
  }

  const sql = `INSERT INTO field_records (farmer, crop, soil, moisture, date, note)
               VALUES (?, ?, ?, ?, ?, ?)`;

  db.run(
    sql,
    [data.farmer, data.crop, data.soil, data.moisture, data.date, data.note],
    function (error) {
      if (error) {
        console.error("Create error:", error.message);
        return res.status(500).json({ message: "Could not save the field record." });
      }

      db.get("SELECT * FROM field_records WHERE id = ?", [this.lastID], (readError, row) => {
        if (readError) {
          return res.status(500).json({ message: "Record saved, but could not read it back." });
        }
        res.status(201).json(row);
      });
    }
  );
});

// UPDATE: change an existing field observation.
app.put("/records/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Invalid record ID." });
  }

  const data = validateRecord(req.body);
  if (typeof data === "string") {
    return res.status(400).json({ message: data });
  }

  const sql = `UPDATE field_records
               SET farmer = ?, crop = ?, soil = ?, moisture = ?, date = ?, note = ?
               WHERE id = ?`;

  db.run(
    sql,
    [data.farmer, data.crop, data.soil, data.moisture, data.date, data.note, id],
    function (error) {
      if (error) {
        console.error("Update error:", error.message);
        return res.status(500).json({ message: "Could not update the field record." });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: "Field record not found." });
      }

      db.get("SELECT * FROM field_records WHERE id = ?", [id], (readError, row) => {
        if (readError) {
          return res.status(500).json({ message: "Record updated, but could not read it back." });
        }
        res.json(row);
      });
    }
  );
});

// DELETE: remove one field observation by its ID.
app.delete("/records/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Invalid record ID." });
  }

  db.run("DELETE FROM field_records WHERE id = ?", [id], function (error) {
    if (error) {
      console.error("Delete error:", error.message);
      return res.status(500).json({ message: "Could not delete the field record." });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: "Field record not found." });
    }
    res.json({ message: "Field record deleted successfully." });
  });
});

// Create the table before accepting requests.
const createTableSql = `
  CREATE TABLE IF NOT EXISTS field_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    farmer TEXT NOT NULL,
    crop TEXT NOT NULL,
    soil TEXT NOT NULL,
    moisture INTEGER NOT NULL CHECK (moisture >= 0 AND moisture <= 100),
    date TEXT NOT NULL,
    note TEXT DEFAULT ''
  )
`;

// Keep the three sample records from the original Khetora JSON Server project.
const sampleRecords = [
  {
    farmer: "Ramesh Patel",
    crop: "Tomato",
    soil: "Medium",
    moisture: 58,
    date: "2026-10-28",
    note: "Leaves look healthy near the north plot.",
  },
  {
    farmer: "Sunita Devi",
    crop: "Rice",
    soil: "Wet",
    moisture: 84,
    date: "2026-10-29",
    note: "Water level is good, check drainage after rain.",
  },
  {
    farmer: "Mahesh Gowda",
    crop: "Wheat",
    soil: "Dry",
    moisture: 30,
    date: "2026-10-30",
    note: "Soil is dry, plan watering tomorrow morning.",
  },
];

function startServer() {
  app.listen(PORT, () => {
    console.log(`Khetora API running on http://localhost:${PORT}`);
    console.log(`SQLite database file: ${databasePath}`);
  });
}

db.run(createTableSql, (tableError) => {
  if (tableError) {
    console.error("Could not create field_records table:", tableError.message);
    process.exit(1);
  }

  // Seed sample data only when the table is empty. Existing records are not overwritten.
  db.get("SELECT COUNT(*) AS total FROM field_records", [], (countError, row) => {
    if (countError) {
      console.error("Could not check existing records:", countError.message);
      process.exit(1);
    }

    if (row.total > 0) {
      console.log("Existing field records found. Sample data was not added again.");
      return startServer();
    }

    const insertSql = `INSERT INTO field_records (farmer, crop, soil, moisture, date, note)
                       VALUES (?, ?, ?, ?, ?, ?)`;
    const statement = db.prepare(insertSql);

    sampleRecords.forEach((record) => {
      statement.run([
        record.farmer,
        record.crop,
        record.soil,
        record.moisture,
        record.date,
        record.note,
      ]);
    });

    statement.finalize((seedError) => {
      if (seedError) {
        console.error("Could not add sample records:", seedError.message);
        process.exit(1);
      }
      console.log("Sample Khetora field records added.");
      startServer();
    });
  });
});
