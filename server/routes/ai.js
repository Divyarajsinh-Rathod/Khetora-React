import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import { all, get, run } from "../db.js";
import { CROPS_CATALOG, findCropByName } from "../data/cropsCatalog.js";
import { fetchNasaSoilMoisture, fetchOpenMeteoWeather } from "./weather.js";
import { buildCropPathologyReport } from "../services/cropPathologyAdvisor.js";
import { buildGroundedAssistantReply } from "../services/assistantSynthesizer.js";
import { getAssistantLocale } from "../data/assistantI18n.js";
import { localizeCropName } from "../data/multilingualNames.js";

const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, "../..");

const ML_URL = () => process.env.ML_SERVICE_URL || "http://127.0.0.1:8001";

const LANGUAGE_LABELS = {
  en: "English",
  hi: "Hindi (हिन्दी, Devanagari script)",
  gu: "Gujarati (ગુજરાતી, Gujarati script)",
  kn: "Kannada (ಕನ್ನಡ, Kannada script)",
  ta: "Tamil (தமிழ், Tamil script)",
  te: "Telugu (తెలుగు, Telugu script)",
  mr: "Marathi (मराठी, Devanagari script)",
  bn: "Bengali (বাংলা, Bengali script)",
  ml: "Malayalam (മലയാളം, Malayalam script)",
  pa: "Punjabi (ਪੰਜਾਬੀ, Gurmukhi script)"
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

function hasValidImageMagicBytes(buf) {
  if (!buf || buf.length < 12) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";
  return isJpeg || isPng || isWebp;
}

function safeJsonParse(rawText) {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callMlService(endpoint, options = {}) {
  const response = await fetch(`${ML_URL()}${endpoint}`, {
    ...options,
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || data.message || `ML service error (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
}

const INDIC_TERM_HINTS = [
  [/टमाटर|tamatar|ટમેટા|ટમેટાં|टोमॅटो|ಟೊಮೆಟೊ|தக்காளி|టమాటా|టమోటా|টমেটো|തക്കാളി|ਟਮਾਟਰ/i, "tomato"],
  [/पीले|पीला|pila|પીળા|पिवळे|ಹಳದಿ|மஞ்சள்|పసుపు|হলুদ|മഞ്ഞ|ਪੀਲੇ/i, "yellow leaves chlorosis"],
  [/गुलाब|gulab|ગુલાબ|ಗುಲಾಬಿ|ரோஜா|గులాబీ|গোলাপ|റോസ്|ਗੁलाब|ਗੁਲਾਬ/i, "rose flower"],
  [/मिर्च|mirchi|મરચા|મરચાં|मिरची|ಮೆಣಸಿನಕಾಯಿ|மிளகாய்|మిరప|মরিচ|മുളക്|ਮਿਰਚ/i, "chilli"],
  [/बैंगन|baingan|રીંગણ|वांगी|वांगे|ಬದನೆ|கத்தரி|వంకాయ|বেগুন|വഴുതന|ਬੈਂਗਣ/i, "brinjal eggplant"],
  [/आलू|बटाटा|બટાકા|आलೂ|உருளை|బంగాళదుంప|আলু|ਆਲੂ|potato|alu|aloo/i, "potato blight"],
  [/प्याज|कांदा|ડુંગળી|ಈರುಳ್ಳಿ|வெங்காயம்|ఉల్లిపాయ|পেঁয়াজ|ਪਿਆਜ਼|onion|pyaj|kanda/i, "onion thrips"],
  [/कपास|कापूस|કપાસ|ಹತ್ತಿ|பருத்தி|పత్తి|তুলা|ਨਰਮਾ|cotton|kapas/i, "cotton bollworm"],
  [/मूंगफली|શेंगदाणा|મગફળી|ಶೇಂಗಾ|நிலக்கடலை|వేరుశనగ|groundnut|mungfali/i, "groundnut tikka gypsum"],
  [/गेहूं|gehu|ઘઉં|गहू|ಗೋಧಿ|கோதுமை|గోధుమ|গম|ഗോതമ്പ്|ਕਣਕ/i, "wheat"],
  [/धान|चावल|ડાંગર|भात|ಭತ್ತ|நெல்|వరి|ধান|നെല്ല്|ਝੋਨਾ/i, "rice paddy"],
  [/आम|आंबा|કેરી|ಮಾವಿನ|மாம்பழம்|మామిడి|আম|ਅੰਬ|mango/i, "mango orchard"],
  [/केला|केळी|કેળા|ಬಾಳೆ|வாழை|అరటి|কলা|ਕੇਲਾ|banana/i, "banana orchard"],
  [/बारिश|वर्षा|વરસાદ|पाऊस|ಮಳೆ|மழை|వర్షం|বৃষ্টি|മഴ|ਮੀਂਹ/i, "heavy rain rainfall drainage"],
  [/पाला|ठंड|हिम|गर्मी|लू|heatwave|frost|cold/i, "heatwave frost cold mulch"],
  [/ड्रिप|टपक|ફુવારા|ટપક|सिंचाई|drip|sprinkler|पિયત/i, "drip sprinkler irrigation pmksy water"],
  [/बीज|बुवाई|बियाणे|બીજ|seed|sowing|nursery/i, "seed sowing germination trichoderma"],
  [/कटाई|कापणी|લણણી|harvest|storage|threshing/i, "harvest storage drying"],
  [/खाद|उर्वरक|ખાતર|खत|ಗೊಬ್ಬರ|உரம்|ఎరువు|সার|വളം|ਖਾਦ/i, "fertiliser npk soil"],
  [/कीट|कीड़े|જીવાત|किडी|ಕೀಟ|பூச்சி|పురుగు|পোকা|കീടം|ਕੀੜੇ/i, "insects pests ipm"],
  [/मिट्टी|જમીન|माती|ಮಣ್ಣು|மண்|నేల|মাটি|മണ്ണ്|ਮਿੱਟੀ/i, "soil quality organic"],
  [/योजना|યોજના|ಯೋಜನೆ|திட்டம்|పథకం|প্রকল্প|പദ്ധതി|ਸਕੀਮ|किसान/i, "scheme pm-kisan pmfby"]
];

function expandIndicQuery(rawQuery = "") {
  const hints = [];
  for (const [regex, eng] of INDIC_TERM_HINTS) {
    if (regex.test(rawQuery)) hints.push(eng);
  }
  return hints.length ? `${rawQuery} ${hints.join(" ")}` : rawQuery;
}

function localFallbackRag(query, topK = 4) {
  try {
    const corpusPath = path.join(rootDir, "server/data/knowledge_corpus.json");
    const docs = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
    const expanded = expandIndicQuery(query);
    const tokens = String(expanded || "")
      .toLowerCase()
      .split(/[\s,?.!।]+/)
      .filter((t) => t.length >= 2);
    const scored = [];
    for (const d of docs) {
      const hay = `${d.title} ${(d.keywords || []).join(" ")} ${d.content}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      if (score > 0) scored.push({ ...d, score });
    }
    for (const c of CROPS_CATALOG) {
      const hay = `${c.name} ${c.botanicalName} ${c.category} ${c.commonDiseases.join(" ")} ${c.commonPests.join(" ")}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      if (score > 0) {
        scored.push({
          id: `crop-${c.id}`,
          title: `${c.name} (${c.botanicalName})`,
          category: c.category,
          content: `Seasons: ${c.seasons.join(", ")}. Soils: ${c.suitableSoils.join(", ")}. Water: ${c.waterNeed}. Fertiliser: ${c.fertiliserGuidance}. Diseases: ${c.commonDiseases.join(", ")}. Pests: ${c.commonPests.join(", ")}.`,
          source_name: c.source?.name || "ICAR",
          source_url: c.source?.url || "https://icar.org.in",
          score
        });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  } catch {
    return [];
  }
}

async function callVisionGemini(imageBuffer, mimeType, promptText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: promptText },
            {
              inlineData: {
                mimeType,
                data: imageBuffer.toString("base64")
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    })
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini Vision error ${response.status}: ${errText.slice(0, 140)}`);
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return safeJsonParse(text);
}

async function callVisionOpenAI(imageBuffer, mimeType, promptText) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const dataUri = `data:${mimeType};base64,${imageBuffer.toString("base64")}`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptText },
            { type: "image_url", image_url: { url: dataUri } }
          ]
        }
      ]
    })
  });
  if (!response.ok) throw new Error(`OpenAI Vision error ${response.status}`);
  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || "";
  return safeJsonParse(text);
}

async function callTextLLM(systemPrompt, userPrompt) {
  // 1. Google Gemini API
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.3 }
      })
    });
    if (!response.ok) throw new Error(`Gemini API returned ${response.status}`);
    const data = await response.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (answer) return { answer, provider: `Google Gemini (${model})` };
  }

  // 2. OpenAI API
  if (process.env.OPENAI_API_KEY) {
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!response.ok) throw new Error(`OpenAI API returned ${response.status}`);
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (answer) return { answer, provider: `OpenAI (${model})` };
  }

  // 3. Groq API (OpenAI compatible)
  if (process.env.GROQ_API_KEY) {
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!response.ok) throw new Error(`Groq API returned ${response.status}`);
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (answer) return { answer, provider: `Groq (${model})` };
  }

  // 4. Local Ollama
  if (process.env.OLLAMA_BASE_URL) {
    const model = process.env.OLLAMA_MODEL || "llama3.2";
    const base = process.env.OLLAMA_BASE_URL.replace(/\/+$/, "");
    const response = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
    const data = await response.json();
    const answer = data?.message?.content;
    if (answer) return { answer, provider: `Ollama (${model})` };
  }

  return null;
}

router.get("/status", async (_req, res) => {
  let mlHealth = null;
  let mlOnline = false;
  try {
    mlHealth = await callMlService("/health");
    mlOnline = true;
  } catch (err) {
    mlHealth = { error: err.message };
  }

  res.json({
    mlOnline,
    mlHealth,
    providers: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      ollamaConfigured: Boolean(process.env.OLLAMA_BASE_URL),
      nasaEarthdataConfigured: Boolean(process.env.NASA_EARTHDATA_TOKEN)
    }
  });
});

// MODULE 1: AI CROP, PLANT AND DISEASE DOCTOR
router.post("/disease", upload.single("image"), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: "Please select or capture a plant photo first." });
    }
    if (!hasValidImageMagicBytes(req.file.buffer)) {
      return res.status(400).json({ message: "Unsupported file format. Upload a JPG, PNG, or WEBP photograph." });
    }

    const cropHint = typeof req.body?.crop_hint === "string" ? req.body.crop_hint.trim().slice(0, 80) : "";
    const plantPart = typeof req.body?.plant_part === "string" ? req.body.plant_part.trim().toLowerCase().slice(0, 30) : "leaves";
    const lang = LANGUAGE_LABELS[req.body?.language] ? req.body.language : "en";
    const langName = LANGUAGE_LABELS[lang];

    // Step 1: Run deterministic OpenCV + optional ONNX CV screening via Python ML service
    let cvResult;
    try {
      const formData = new FormData();
      formData.append("crop_hint", cropHint);
      formData.append("plant_part", plantPart);
      formData.append("image", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || "plant.jpg");
      cvResult = await callMlService("/predict/disease", { method: "POST", body: formData });
    } catch (mlErr) {
      return res.status(503).json({
        message: "Python ML screening service is not running. Start ml/app.py on port 8001 to analyze plant images.",
        detail: mlErr.message
      });
    }

    const cv = cvResult.cv_metrics || {};
    const qualityIssues = cv.quality_issues || [];
    const unclearByCv = qualityIssues.includes("low_plant_visibility") || (qualityIssues.includes("low_sharpness") && (cv.sharpness_laplacian || 0) < 12);

    // Step 2: If Vision LLM is configured AND image is usable, request rich structured multilingual diagnosis
    let visionAnalysis = null;
    let visionError = null;
    const hasVisionKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);

    if (hasVisionKey && !unclearByCv) {
      const visionPrompt = `You are Khetora AI Plant Doctor, an agricultural plant pathology and horticulture specialist helping Indian farmers.
Respond STRICTLY in ${langName}. Every descriptive string in the JSON must be written clearly and simply in ${langName}.
Farmer's selected crop/plant: "${cropHint || "Not specified"}".
Affected plant part selected: "${plantPart}".
Measured OpenCV visual telemetry on this plant photo:
- Foliage coverage: ${cv.foliage_coverage_pct}%
- Healthy green area: ${cv.healthy_green_pct}%
- Yellowing (chlorosis): ${cv.chlorosis_yellowing_pct}%
- Brown/dark spots (necrosis): ${cv.necrosis_browning_pct}%
- Pale powdery surface: ${cv.pale_powdery_pct}%
- Rust/orange discoloration: ${cv.rust_orange_pct}%
- Distinct lesion regions: ${cv.detected_lesion_regions}

Analyze the photograph carefully across agricultural crops, vegetables, fruits, flowers, medicinal, and garden plants.
MANDATORY SAFETY & HONESTY RULES:
1. If the photo is blurry, too distant, not a plant/leaf, or visually inconclusive, set "isInconclusive": true, "confidence": <= 0.4, "severity": "uncertain", and advise capturing a sharper close-up leaf photo and consulting a local Krishi Vigyan Kendra (KVK).
2. NEVER invent exact chemical pesticide dosage rates or claim 100% certainty.
3. For any chemical option, mention only active ingredients/categories generally used for that condition in ICAR/CIBRC guidance and explicitly instruct checking CIBRC registration, product label dosage, PPE, and Pre-Harvest Interval with a local KVK/agri officer.

Return valid JSON matching this exact structure:
{
  "isInconclusive": boolean,
  "identifiedPlant": string,
  "conditionName": string,
  "category": "healthy" | "fungal" | "bacterial" | "viral" | "pest" | "nutrient_deficiency" | "environmental_stress" | "uncertain",
  "confidence": number (0.0 to 1.0),
  "severity": "low" | "moderate" | "high" | "uncertain",
  "visibleSymptoms": string[],
  "possibleCauses": string[],
  "recommendedTreatment": string[],
  "preventiveMeasures": string[],
  "organicOptions": string[],
  "chemicalOptions": string[],
  "pesticideSafetyPrecautions": string,
  "whenToConsultExpert": string,
  "limitations": string,
  "sources": string[]
}`;
      try {
        if (process.env.GEMINI_API_KEY) {
          visionAnalysis = await callVisionGemini(req.file.buffer, req.file.mimetype, visionPrompt);
        } else if (process.env.OPENAI_API_KEY) {
          visionAnalysis = await callVisionOpenAI(req.file.buffer, req.file.mimetype, visionPrompt);
        }
      } catch (err) {
        visionError = err.message;
      }
    }

    const baseAdvisorReport = buildCropPathologyReport({
      cvResult,
      cropHint,
      plantPart,
      lang,
      visionError
    });

    let finalReport;
    if (visionAnalysis && typeof visionAnalysis === "object") {
      finalReport = {
        ...baseAdvisorReport,
        ...visionAnalysis,
        ok: true,
        mode: "ai_vision_plus_opencv",
        language: lang,
        cropHint,
        plantPart,
        cvMetrics: cv,
        onnxPrediction: cvResult.onnx_prediction
      };
    } else if (cvResult.onnx_prediction && !unclearByCv) {
      const onnx = cvResult.onnx_prediction;
      finalReport = {
        ...baseAdvisorReport,
        ok: true,
        mode: "trained_mobilenetv2_onnx",
        language: lang,
        cropHint,
        plantPart,
        cvMetrics: cv,
        onnxPrediction: onnx,
        isInconclusive: onnx.low_confidence,
        identifiedPlant: cropHint || onnx.top_label.split("___")[0].replace(/_/g, " "),
        conditionName: onnx.top_label.replace(/___/g, " — ").replace(/_/g, " "),
        category: onnx.top_label.toLowerCase().includes("healthy") ? "healthy" : baseAdvisorReport.category,
        confidence: onnx.confidence,
        severity: onnx.low_confidence ? "uncertain" : cvResult.preliminary_severity,
        visualPatternCode: cvResult.visual_pattern_code,
        limitations: "Classification comes from the trained MobileNetV2 ONNX model + OpenCV telemetry.",
        sources: ["Trained MobileNetV2 ONNX Model", ...(baseAdvisorReport.sources || [])]
      };
    } else {
      finalReport = baseAdvisorReport;
    }

    // Persist diagnosis record in SQLite
    await run(
      `INSERT INTO diagnosis_history (crop_hint, identified_plant, condition_name, category, confidence, severity, mode, language, summary_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cropHint,
        finalReport.identifiedPlant || "",
        finalReport.conditionName || finalReport.visualPatternCode || "Visual screening",
        finalReport.category || "uncertain",
        finalReport.confidence ?? null,
        finalReport.severity || "uncertain",
        finalReport.mode,
        lang,
        JSON.stringify(finalReport)
      ]
    );

    res.json(finalReport);
  } catch (error) {
    console.error("Disease doctor error:", error);
    res.status(500).json({ message: "Could not complete plant image analysis." });
  }
});

router.get("/disease/history", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM diagnosis_history ORDER BY id DESC LIMIT 25");
    res.json(rows.map((r) => ({ ...r, summary: safeJsonParse(r.summary_json) })));
  } catch {
    res.status(500).json({ message: "Could not load diagnosis history." });
  }
});

router.delete("/disease/history/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "Invalid ID." });
  try {
    await run("DELETE FROM diagnosis_history WHERE id = ?", [id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not delete record." });
  }
});

// MODULE 2: AI SMART IRRIGATION ADVISOR
router.post("/irrigation", async (req, res) => {
  try {
    const { crop, soil_type, growth_stage, latitude, longitude, location_name, area, area_unit } = req.body || {};
    if (!crop || !soil_type || !growth_stage) {
      return res.status(400).json({ message: "Crop, soil type, and growth stage are required." });
    }
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      return res.status(400).json({ message: "Please select or detect your farm location first." });
    }

    const [weather, nasa] = await Promise.all([
      fetchOpenMeteoWeather(lat, lon, location_name || "Selected farm"),
      fetchNasaSoilMoisture(lat, lon)
    ]);

    const cropInfo = findCropByName(crop);
    const stageKey = String(growth_stage).toLowerCase();
    const cropKc = cropInfo?.kcByStage?.[stageKey] ?? 1.0;

    const areaVal = area && Number(area) > 0 ? Number(area) : null;
    const areaAcres = areaVal ? (area_unit === "hectare" ? areaVal * 2.47105 : areaVal) : null;

    const mlPayload = {
      crop,
      soil_type,
      growth_stage: stageKey,
      crop_kc: cropKc,
      area_acres: areaAcres,
      modelled_root_moisture_pct: weather.soilMoisture?.estimatedRelativeMoisturePct ?? 45,
      nasa_gwettop_pct: nasa.power?.available ? nasa.power.surfaceWetness0to5cmPct : null,
      nasa_gwetroot_pct: nasa.power?.available ? nasa.power.rootZoneWetness10to100cmPct : null,
      rain_past_7d_mm: weather.past7Days?.rainfallMm ?? 0,
      rain_next_48h_mm: weather.next48Hours?.rainfallMm ?? 0,
      rain_prob_max_48h: weather.next48Hours?.maxProbabilityPct ?? 0,
      et0_daily_mm: weather.et0DailyMm ?? 4.0,
      temp_max_c: Number(weather.daily?.temperature_2m_max?.[0] ?? weather.current?.temperature_2m ?? 30),
      humidity_pct: Number(weather.current?.relative_humidity_2m ?? 55),
      wind_kmh: Number(weather.current?.wind_speed_10m ?? 10)
    };

    const prediction = await callMlService("/predict/irrigation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mlPayload)
    });

    const responsePayload = {
      ...prediction,
      location: weather.location,
      weatherContext: {
        past7dRainfallMm: weather.past7Days?.rainfallMm ?? 0,
        next48hRainfallMm: weather.next48Hours?.rainfallMm ?? 0,
        next48hRainProbMaxPct: weather.next48Hours?.maxProbabilityPct ?? 0,
        et0DailyMm: weather.et0DailyMm,
        currentTempC: weather.current?.temperature_2m,
        currentHumidityPct: weather.current?.relative_humidity_2m,
        windSpeedKmh: weather.current?.wind_speed_10m
      },
      dataSources: {
        weatherAndModelledSoil: {
          provider: "Open-Meteo",
          isPhysicalSensor: false,
          layers: weather.soilMoisture
        },
        satelliteSoilWetness: nasa.power,
        smapMetadata: nasa.smapCmr
      }
    };

    await run(
      `INSERT INTO irrigation_history (crop, soil_type, growth_stage, area, area_unit, location_name, latitude, longitude, estimated_moisture, priority_code, result_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crop,
        soil_type,
        stageKey,
        areaVal,
        area_unit || "acre",
        weather.location.name,
        lat,
        lon,
        responsePayload.estimated_soil_moisture_pct,
        responsePayload.priority_code,
        JSON.stringify(responsePayload)
      ]
    );

    res.json(responsePayload);
  } catch (error) {
    console.error("Irrigation advisor error:", error.message);
    res.status(error.status || 502).json({
      message: error.message || "Could not compute irrigation recommendation. Ensure Python ML service is running."
    });
  }
});

router.get("/irrigation/history", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM irrigation_history ORDER BY id DESC LIMIT 20");
    res.json(rows.map((r) => ({ ...r, result: safeJsonParse(r.result_json) })));
  } catch {
    res.status(500).json({ message: "Could not load irrigation history." });
  }
});

// MODULE 3: AI CROP YIELD PREDICTION
router.get("/yield/options", async (_req, res) => {
  try {
    const data = await callMlService("/yield/options");
    res.json(data);
  } catch (error) {
    res.status(503).json({
      message: "Python ML service is unavailable. Start ml/app.py on port 8001 to load yield prediction regions and crops.",
      detail: error.message
    });
  }
});

router.get("/yield/metrics", (_req, res) => {
  try {
    const yieldMetricsPath = path.join(rootDir, "ml/models/yield_metrics.json");
    const irrMetricsPath = path.join(rootDir, "ml/models/irrigation_metrics.json");
    const yieldMetrics = fs.existsSync(yieldMetricsPath) ? JSON.parse(fs.readFileSync(yieldMetricsPath, "utf8")) : null;
    const irrigationMetrics = fs.existsSync(irrMetricsPath) ? JSON.parse(fs.readFileSync(irrMetricsPath, "utf8")) : null;
    res.json({ yieldMetrics, irrigationMetrics });
  } catch {
    res.status(500).json({ message: "Could not read ML evaluation metrics." });
  }
});

router.post("/yield", async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.crop || !body.state || !body.district || !body.area || Number(body.area) <= 0) {
      return res.status(400).json({ message: "Crop, state, district, and positive land area are required." });
    }

    const prediction = await callMlService("/predict/yield", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (prediction.supported) {
      const lang = LANGUAGE_LABELS[body.language] ? body.language : "en";
      const cropInfo = findCropByName(prediction.crop);
      if (cropInfo) {
        const loc = getAssistantLocale(lang).labels;
        const localCrop = localizeCropName(cropInfo, lang);
        prediction.cropGuidance = {
          cropName: localCrop,
          suitableSoils: cropInfo.suitableSoils,
          waterNeed: lang === "en" ? cropInfo.waterNeed : loc.waterAdvice(cropInfo.optimalTempC, cropInfo.phRange),
          fertiliserGuidance: lang === "en" ? cropInfo.fertiliserGuidance : loc.fertAdvice,
          harvestIndicators: lang === "en"
            ? cropInfo.harvestIndicators
            : `${cropInfo.durationDays} ${loc.daysUnit} · ${loc.harvestLabel}`,
          source: cropInfo.source
        };
      } else {
        prediction.cropGuidance = null;
      }

      await run(
        `INSERT INTO yield_history (crop, state, district, season, area, area_unit, soil_type, irrigation_method, estimated_production_tonnes, yield_per_hectare, result_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prediction.crop,
          prediction.state,
          prediction.district,
          prediction.season,
          Number(body.area),
          body.area_unit || "acre",
          body.soil_type || "",
          body.irrigation_method || "",
          prediction.estimated_production_tonnes?.estimate ?? null,
          prediction.yield_per_hectare_tonnes?.estimate ?? null,
          JSON.stringify(prediction)
        ]
      );
    }

    res.json(prediction);
  } catch (error) {
    console.error("Yield prediction error:", error.message);
    res.status(error.status || 502).json({ message: error.message || "Could not generate yield prediction." });
  }
});

router.get("/yield/history", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM yield_history ORDER BY id DESC LIMIT 20");
    res.json(rows.map((r) => ({ ...r, result: safeJsonParse(r.result_json) })));
  } catch {
    res.status(500).json({ message: "Could not load yield history." });
  }
});

// MODULE 4: KHETORA AI FARMING ASSISTANT (RAG + MULTILINGUAL LLM)
router.get("/assistant/history", async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM assistant_messages ORDER BY id ASC LIMIT 60");
    res.json(
      rows.map((r) => {
        const parsed = safeJsonParse(r.sources_json);
        const sources = parsed && !Array.isArray(parsed) && typeof parsed === "object"
          ? parsed.sources || []
          : Array.isArray(parsed) ? parsed : [];
        const ragDocuments = parsed && !Array.isArray(parsed) && typeof parsed === "object"
          ? parsed.ragDocuments || []
          : [];
        const provider = parsed && !Array.isArray(parsed) && typeof parsed === "object"
          ? parsed.provider || null
          : null;
        let msgText = r.message;
        if (typeof msgText === "string" && msgText.startsWith("LLM_NOT_CONFIGURED:")) {
          const fallbackSynth = buildGroundedAssistantReply({
            question: ragDocuments.map((d) => d.title).join(" "),
            lang: r.language || "en",
            ragDocs: ragDocuments
          });
          msgText = fallbackSynth.answer;
        }
        return {
          ...r,
          message: msgText,
          sources,
          ragDocuments,
          provider
        };
      })
    );
  } catch {
    res.status(500).json({ message: "Could not load assistant chat history." });
  }
});

router.delete("/assistant/history", async (_req, res) => {
  try {
    await run("DELETE FROM assistant_messages");
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: "Could not clear assistant history." });
  }
});

router.post("/assistant", async (req, res) => {
  try {
    const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
    const lang = LANGUAGE_LABELS[req.body?.language] ? req.body.language : "en";
    const langName = LANGUAGE_LABELS[lang];
    const rawSearch = typeof req.body?.searchQuery === "string" && req.body.searchQuery.trim() ? req.body.searchQuery.trim() : question;
    const searchQuery = expandIndicQuery(rawSearch);

    if (!question || question.length > 1500) {
      return res.status(400).json({ message: "Please enter a farming question (max 1,500 characters)." });
    }

    await run("INSERT INTO assistant_messages (role, language, message, sources_json) VALUES ('user', ?, ?, '[]')", [lang, question]);

    // 1. Retrieve grounded RAG documents (Python TF-IDF or JS keyword fallback)
    let ragDocs = [];
    try {
      const ragResp = await callMlService("/rag/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery, top_k: 4 })
      });
      ragDocs = ragResp.documents || [];
    } catch {
      ragDocs = localFallbackRag(searchQuery, 4);
    }

    // 2. Pull concise farm context from SQLite preferences + latest field records
    const prefs = await get("SELECT farm_name, location_name, state, district, soil_type, crops_json FROM farmer_preferences WHERE id = 1");
    const recentObs = await all("SELECT crop, soil, moisture, date, note FROM field_records ORDER BY id DESC LIMIT 3");

    const ragContext = ragDocs.length
      ? ragDocs.map((d, idx) => `[Source ${idx + 1}: ${d.title} (${d.source_name} - ${d.source_url})]\n${d.content}`).join("\n\n")
      : "No exact pre-indexed passage matched; rely strictly on verified Indian agronomic principles (ICAR/KVK/SAU) and clearly note if field verification is required.";

    const farmContext = prefs
      ? `Farmer profile: Location=${prefs.location_name || "unspecified"}, State=${prefs.state || "unspecified"}, Soil=${prefs.soil_type || "unspecified"}, Crops=${prefs.crops_json || "[]"}. Recent field logs: ${JSON.stringify(recentObs)}`
      : "";

    const systemPrompt = `You are Khetora AI Farming Assistant, a trustworthy agricultural advisor for Indian farmers covering field crops, vegetables, fruits, flowers, plantation, medicinal & garden plants, irrigation, soil, pests, weather decisions, and government schemes.

MANDATORY LANGUAGE RULE:
Respond ENTIRELY and NATURALLY in ${langName}. Keep agricultural terms simple and easy for a farmer to understand in ${langName}. Never silently switch to English unless a specific official acronym/portal domain (like PM-KISAN, pmkisan.gov.in, ICAR, KVK) needs clarity.

ANSWER STRUCTURE:
1. Acknowledge the farmer's question and identified crop/plant.
2. If essential details (e.g., crop age, soil type, symptom location) are missing, briefly ask clarifying follow-up questions.
3. Give clear, practical step-by-step guidance.
4. Explain WHY each recommendation works.
5. State important safety precautions (never invent chemical pesticide dosages; tell farmers to verify CIBRC-registered labels & Pre-Harvest Intervals with local KVK/agriculture officers; never invent government deadlines or subsidy amounts).
6. Cite trustworthy sources (ICAR, SAUs, KVKs, official .gov.in portals) based on the retrieved context.

RETRIEVED TRUSTWORTHY KNOWLEDGE:
${ragContext}

FARM CONTEXT:
${farmContext}`;

    let llmResult = null;
    let llmError = null;
    try {
      llmResult = await callTextLLM(systemPrompt, question);
    } catch (err) {
      llmError = err.message;
    }

    const sources = ragDocs.map((d) => ({
      title: d.title,
      sourceName: d.source_name,
      sourceUrl: d.source_url
    }));

    const synth = buildGroundedAssistantReply({ question, lang, ragDocs, prefs });
    const seenUrls = new Set();
    const mergedSources = [...sources, ...(synth.extraSources || [])].filter((s) => {
      const k = `${s.sourceUrl}|${s.title}`;
      if (seenUrls.has(k)) return false;
      seenUrls.add(k);
      return true;
    });

    if (llmResult) {
      await run(
        "INSERT INTO assistant_messages (role, language, message, sources_json) VALUES ('assistant', ?, ?, ?)",
        [lang, llmResult.answer, JSON.stringify({ sources: mergedSources, ragDocuments: ragDocs, provider: llmResult.provider })]
      );
      return res.json({
        ok: true,
        llmConfigured: true,
        answerMode: "external_llm_rag",
        provider: llmResult.provider,
        language: lang,
        answer: llmResult.answer,
        sources: mergedSources,
        ragDocuments: ragDocs
      });
    }

    await run(
      "INSERT INTO assistant_messages (role, language, message, sources_json) VALUES ('assistant', ?, ?, ?)",
      [lang, synth.answer, JSON.stringify({ sources: mergedSources, ragDocuments: ragDocs, provider: synth.provider })]
    );

    return res.json({
      ok: true,
      llmConfigured: false,
      answerMode: "grounded_rag_synthesizer",
      provider: synth.provider,
      language: lang,
      answer: synth.answer,
      sources: mergedSources,
      ragDocuments: ragDocs
    });
  } catch (error) {
    console.error("Assistant error:", error);
    res.status(500).json({ message: "Could not process assistant request." });
  }
});

export default router;
