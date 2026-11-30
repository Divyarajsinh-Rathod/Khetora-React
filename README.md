# KHETORA AI — Intelligent Farming and Agricultural Assistance Platform

**KHETORA AI** upgrades the existing **Khetora – Smart Farming** codebase (React + Vite + Tailwind + Express + SQLite + Exercise 8 + HTML5 APIs + Legacy Reference) into a complete, multilingual, mobile-first, AI/ML agricultural platform built for Indian farmers.

---

## Core Capabilities

### Preserved Existing Modules
- **Editorial Overview & Farmer Stories:** Deep forest (`#17372d`), warm ivory (`#f6f3ec`), brushed brass (`#d8c39a`), and earthy brown (`#a77b4e`) aesthetic with Playfair Display + DM Sans + Noto Sans Indian scripts, plus `FarmMediaShowcase` (5 Pexels rice-field clips + Wikimedia birdsong ambience).
- **Exercise 8 Field Journal (`Field Records`):** Full CRUD (`/api/items` and `/records` aliases) backed by SQLite (`server/khetora.db` `field_records` table), path & query filters, input validation, and `Cmd/Ctrl + Enter` submission.
- **HTML5 Field Tools (`Field Tools`):** `localStorage` profile, drag-and-drop photo preview, dark-mode-aware Canvas moisture chart, Web Notifications test, and native HTML5 audio/video elements.

### New AI/ML & Farmer Modules
1. **Complete Multilingual Support (10 Languages, Default: English):**
   - English, हिन्दी (Hindi), ગુજરાતી (Gujarati), ಕನ್ನಡ (Kannada), தமிழ் (Tamil), తెలుగు (Telugu), मराठी (Marathi), বাংলা (Bengali), മലയാളം (Malayalam), and ਪੰਜਾਬੀ (Punjabi).
   - Header language selector switches navigation, forms, labels, weather, AI results, schemes, crop knowledge, notifications, and AI Assistant responses, persisted in `localStorage` (`khetoraLang`) and SQLite (`farmer_preferences`).
2. **Live Government Agricultural Scheme Ticker (Left → Right) & Schemes Page:**
   - Smooth continuous left-to-right marquee in the header linking directly to verified official `.gov.in` portals (`pmkisan.gov.in`, `pmfby.gov.in`, `soilhealth.dac.gov.in`, `pmksy.gov.in`, `enam.gov.in`, `jansamarth.in`, `pgsindia-ncof.gov.in`, `pmkusum.mnre.gov.in`, `midh.gov.in`, `rkvy.da.gov.in`) plus live PIB Agriculture RSS releases when reachable.
3. **Module 1 — AI Crop, Plant & Disease Doctor:**
   - **Upload (Gallery / Drag & Drop)** and **Direct Mobile Camera (`getUserMedia` + native phone camera fallback)** with preview, retake, and remove.
   - OpenCV leaf segmentation & visual telemetry (foliage coverage, chlorophyll green %, chlorosis yellowing %, necrosis browning %, powdery %, rust %, lesion count, Laplacian sharpness check).
   - Supports optional ONNX `MobileNetV2` weights (`ml/train_disease_mobilenetv2.py`) and Vision AI (`GEMINI_API_KEY` or `OPENAI_API_KEY`). Honest `Prototype OpenCV Visual Screening` mode whenever neither Vision API nor trained CNN weights are present—never fabricating diagnoses or pesticide dosages.
4. **Module 2 — AI Smart Irrigation Advisor (Sensorless):**
   - Integrates **Open-Meteo** weather, 7-day past rainfall, 48-hour forecast, `ET0`, and modelled root-zone soil moisture (`0–27 cm`) + **NASA POWER Agroclimatology (`GWETTOP`, `GWETROOT`)** + **NASA Earthdata CMR SMAP (`SPL4SMGP`)** metadata + `GradientBoostingClassifier` (`90.25%` held-out test accuracy on FAO-56 reference scenarios, plus empirical Odisha India sensor benchmark `97.37%` in `ml/models/irrigation_metrics.json`).
   - Strictly separates physical sensor status (`Not connected`) from weather-model, satellite-assimilated, and ML predictions.
5. **Module 3 — AI Crop Yield Prediction:**
   - Trained on **226,709 cleaned Indian Ministry of Agriculture district-wise records (1997–2015)** (`ml/data/crop_production.csv`) with a strict temporal split (Train: `1997–2011`, Validation: `2012–2013`, Held-out Test: `2014–2015`, zero data leakage).
   - Held-out test metrics (`RidgeRegression` selected on `tonnes/ha` RMSE): `MAE = 1.1974 t/ha`, `RMSE = 4.6485 t/ha`, `R² = 0.8742` (`log1p` `R² = 0.9291`).
   - Enforces historical crop + state/district support coverage checks, outputs production & yield ranges (per acre & hectare), and estimates harvesting periods.
6. **Module 4 — Khetora AI & Voice Farming Assistant:**
   - Grounded TF-IDF RAG retrieval across verified ICAR / SAU / Government passages & 47 crop guides (`ml/rag_engine.py`).
   - Conversational multilingual support via `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, or local `OLLAMA_BASE_URL`, plus Web Speech API voice input & spoken TTS output in all 10 Indian languages.
   - Honest RAG Knowledge Base fallback notice when no LLM API key is configured.
7. **Advanced Weather Module & Farm Hub:**
   - Current + 24h hourly + 7-day forecast, wind direction, cloud cover, past rainfall, `ET0`, modelled soil moisture, and weather-triggered farming advisories.
   - **Personal Farm Dashboard**, **47-Plant Knowledge Centre** (cereals, pulses, oilseeds, vegetables, fruits, flowers, spices, medicinal & garden plants), **Smart Notifications**, **Farm Activity Calendar**, and **Agricultural Expense Tracker**.

---

## Requirements on macOS

- **Node.js 20.17.0+** (verified on Node 26)
- **Python 3.10+** (verified with Python 3.14 at `/usr/local/bin/python3`)

---

## API Keys Configuration (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```bash
cp server/.env.example server/.env
```

| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Optional (Recommended) | Enables conversational AI Assistant in all 10 languages & Vision Plant Disease Doctor |
| `OPENAI_API_KEY` | Optional | Alternative Vision / Chat LLM provider |
| `GROQ_API_KEY` | Optional | Alternative fast Chat LLM provider |
| `OLLAMA_BASE_URL` | Optional | Local LLM server (e.g. `http://127.0.0.1:11434`) |
| `NASA_EARTHDATA_TOKEN` | Optional | Authenticated direct NASA SMAP granule downloads (NASA POWER & CMR metadata work without a key) |

> **Works out-of-the-box without API keys:** Open-Meteo Weather, NASA POWER Soil Wetness, NASA SMAP CMR metadata, Smart Irrigation ML, Crop Yield ML, OpenCV Plant Screening, ICAR/KVK RAG Knowledge Search, Verified Govt Schemes, PIB RSS updates, and all SQLite Farm Hub modules.

---

## Exact Commands to Run on macOS

### Option A — Three Separate Terminals (Recommended for Development)

**Terminal 1 — Python ML Service (Port 8001):**
```bash
cd ml
/usr/local/bin/python3 app.py
```
*(Or create a dedicated venv first: `python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && python app.py`)*

**Terminal 2 — Express + SQLite Backend (Port 3001):**
```bash
cd server
npm install
npm start
```

**Terminal 3 — React + Vite Frontend (Port 5173):**
```bash
npm install
npm run dev
```
Open **<http://localhost:5173>** in your browser.

### Option B — Single Launcher Script
```bash
chmod +x scripts/start-khetora.sh
./scripts/start-khetora.sh
```

### Production Build & Verification Commands
```bash
npm run build
npm run verify:i18n
node scripts/test-integration.mjs
```

### Re-training ML Models
```bash
/usr/local/bin/python3 ml/train_yield_model.py
/usr/local/bin/python3 ml/train_irrigation_model.py
# Optional PyTorch MobileNetV2 ONNX training when PlantVillage images are placed in ml/data/plant_disease_dataset/:
/usr/local/bin/python3 ml/train_disease_mobilenetv2.py --epochs 8
```

---

## Feature Testing Checklist

- [ ] Backend `/health` returns `200 OK` (`database: "SQLite"`) and Python ML `/health` returns `200 OK` (`mlOnline: true` on `/api/ai/status`)
- [ ] Exercise 8 CRUD: Create, read, search, filter by crop/soil, edit, and delete field records in `Field Records`
- [ ] Language selector switches entire UI (all pages, forms, buttons, errors, weather, schemes, AI results) across all 10 Indian languages and persists across page reloads
- [ ] Scheme ticker scrolls smoothly **left to right**, pauses on hover, and opens verified `.gov.in` websites in a new tab
- [ ] AI Disease Doctor: upload gallery photo, test drag-and-drop, open camera / phone picker fallback, preview, retake/remove, and verify OpenCV/AI report + SQLite history
- [ ] Smart Irrigation Advisor: detect location or search town, pick crop/soil/stage, verify Open-Meteo + NASA POWER + ML priority and explicit `Physical Sensor: Not connected` differentiation
- [ ] Crop Yield Prediction: test supported crop+district (`Wheat` in `Anand, Gujarat`) and unsupported combination (`Apple` in `Anand, Gujarat`) to confirm coverage guard + metrics display
- [ ] AI & Voice Assistant: test example chips, voice microphone input, spoken answer TTS, and RAG sources
- [ ] Weather Desk: verify current weather, 24h hourly strip, 7-day forecast, modelled soil moisture card, and farming advisories
- [ ] Farm Hub: test Farm Dashboard profile save, 47-plant Knowledge Centre filter, Activity Calendar, Expense Tracker, Smart Notifications, and HTML5 Field Tools
- [ ] Mobile Responsiveness: inspect at `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, and `1440px` with zero horizontal scrolling
