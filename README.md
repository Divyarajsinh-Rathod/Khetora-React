# Khetora – Field Observation Records (React + Express + SQLite)

Khetora is a simple smart-farming field observation application. This version keeps the existing React interface and replaces JSON Server with an Express.js backend and a local SQLite database, following the faculty's SQLite + Node server workflow.

## Features

- **Create:** Save a field observation with farmer name, crop, soil condition, moisture, date and note.
- **Read:** Load all saved field observations from SQLite.
- **Update:** Edit an existing observation.
- **Delete:** Delete an observation after confirmation.
- **Search:** Filter observations by farmer, crop or note.
- Input validation on the server before data is saved.
- The database and table are created automatically when the backend starts.

## Technology used

- React and Vite – frontend
- Node.js and Express.js – REST API backend
- SQLite – local relational database (`server/khetora.db`)
- `cors` – allows the local React app to call the backend
- `sqlite3` – connects Node.js to SQLite

## Project structure

```text
khetora-react/
├── src/
│   ├── components/
│   │   ├── Field.jsx
│   │   ├── RecordCard.jsx
│   │   ├── RecordForm.jsx
│   │   └── SearchBar.jsx
│   ├── api.js
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── server/
│   ├── server.js
│   └── package.json
├── index.html
├── package.json
└── README.md
```

## How to run on macOS, Windows or Linux

You need Node.js and npm installed.

### 1. Install frontend dependencies

Open Terminal in the main `khetora-react` folder:

```bash
npm install
```

### 2. Install backend dependencies

Open a second terminal (or run these commands after the first installation):

```bash
cd server
npm install
```

### 3. Start the SQLite backend

From the `server` folder:

```bash
node server.js
```

The server creates `khetora.db` and the `field_records` table automatically. On the first run, it inserts the three demonstration field observations from the previous Khetora `db.json` file. It does not insert them again on later runs, and it does not overwrite existing records.

Expected terminal output:

```text
Connected to SQLite database.
Sample Khetora field records added.
Khetora API running on http://localhost:3001
SQLite database file: .../server/khetora.db
```

Keep this terminal running.

### 4. Start the React frontend

Open a third terminal in the main `khetora-react` folder:

```bash
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## API routes

| Operation | Method | Endpoint | Purpose |
|---|---|---|---|
| Health check | GET | `/health` | Check the backend |
| Read | GET | `/records` | Get all field records |
| Create | POST | `/records` | Add a field record |
| Update | PUT | `/records/:id` | Edit a field record |
| Delete | DELETE | `/records/:id` | Delete a field record |

The frontend search filters the records returned by `GET /records`.

## Verify the backend

Open these URLs while the backend is running:

- http://localhost:3001/health
- http://localhost:3001/records

The first URL should return a health message. The second should return the field records as JSON.

## Verify SQLite data

Install DB Browser for SQLite if you want a graphical view. Open `server/khetora.db`, select the `field_records` table, and open **Browse Data**.

You can also use the `sqlite3` command-line program if it is installed:

```bash
sqlite3 server/khetora.db
```

Then run:

```sql
.tables
SELECT * FROM field_records;
.quit
```

## How CRUD works

1. The React form collects the field observation.
2. `src/api.js` sends an HTTP request to the Express API.
3. `server/server.js` validates the values and runs a parameterised SQL query.
4. SQLite stores the record in `server/khetora.db`.
5. Express returns the saved or updated record to React.
6. React refreshes the displayed record list.

## Important note about the faculty example

The faculty demonstration uses a student example with Name and Course fields. This project applies the same React → Express → SQLite architecture and CRUD operations to Khetora's existing farming records, so the existing farmer, crop, soil, moisture, date and field-note interface is retained.
