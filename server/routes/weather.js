import { Router } from "express";

const router = Router();
const weatherCache = new Map();
const nasaCache = new Map();

function cacheGet(map, key, ttlMs) {
  const entry = map.get(key);
  if (entry && Date.now() - entry.ts < ttlMs) return entry.data;
  return null;
}

function cacheSet(map, key, data) {
  if (map.size > 80) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
  map.set(key, { ts: Date.now(), data });
}

function buildWeatherAdvisories(data, past7dRainMm, next48hRainMm) {
  const advisories = [];
  const daily = data.daily || {};
  const current = data.current || {};
  const maxTemps = daily.temperature_2m_max || [];
  const minTemps = daily.temperature_2m_min || [];
  const precipSums = daily.precipitation_sum || [];
  const precipProbs = daily.precipitation_probability_max || [];
  const windMax = daily.wind_speed_10m_max || [];

  // Forecast slice starts after past 7 days if past_days=7 is present
  const todayStr = current.time ? current.time.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const startIdx = Math.max(0, (daily.time || []).findIndex((d) => d >= todayStr));
  const futureMaxTemps = maxTemps.slice(startIdx, startIdx + 5);
  const futureMinTemps = minTemps.slice(startIdx, startIdx + 5);
  const futureRain = precipSums.slice(startIdx, startIdx + 3);
  const futureProbs = precipProbs.slice(startIdx, startIdx + 3);
  const futureWind = windMax.slice(startIdx, startIdx + 2);

  const peakRainDay = Math.max(0, ...futureRain.map(Number));
  const peakProb = Math.max(0, ...futureProbs.map((v) => Number(v || 0)));
  const peakTemp = Math.max(-99, ...futureMaxTemps.map(Number));
  const lowestTemp = Math.min(99, ...futureMinTemps.map(Number));
  const curHumidity = Number(current.relative_humidity_2m ?? 0);
  const curTemp = Number(current.temperature_2m ?? 25);
  const curWind = Number(current.wind_speed_10m ?? 0);

  if (peakRainDay >= 30 || next48hRainMm >= 35) {
    advisories.push({
      code: "HEAVY_RAIN",
      severity: "warning",
      metricValue: `${Math.round(Math.max(peakRainDay, next48hRainMm))} mm`,
      category: "weather"
    });
  }
  if (peakTemp >= 39) {
    advisories.push({
      code: "HEAT_STRESS",
      severity: "warning",
      metricValue: `${Math.round(peakTemp)}°C`,
      category: "weather"
    });
  }
  if (lowestTemp <= 4) {
    advisories.push({
      code: "COLD_FROST_RISK",
      severity: "warning",
      metricValue: `${Math.round(lowestTemp)}°C`,
      category: "weather"
    });
  }
  if (curHumidity >= 82 && curTemp >= 18 && curTemp <= 31) {
    advisories.push({
      code: "HIGH_DISEASE_HUMIDITY",
      severity: "caution",
      metricValue: `${Math.round(curHumidity)}% RH`,
      category: "disease_risk"
    });
  }
  if (curWind >= 20 || (futureWind[0] ?? 0) >= 24) {
    advisories.push({
      code: "HIGH_WIND_NO_SPRAY",
      severity: "caution",
      metricValue: `${Math.round(Math.max(curWind, futureWind[0] || 0))} km/h`,
      category: "field_work"
    });
  } else if (peakProb < 30 && curWind < 15 && peakRainDay < 2) {
    advisories.push({
      code: "GOOD_SPRAY_WINDOW",
      severity: "good",
      metricValue: `${Math.round(curWind)} km/h`,
      category: "field_work"
    });
  }

  if (past7dRainMm < 3 && next48hRainMm < 3 && peakTemp >= 32) {
    advisories.push({
      code: "DRY_SPELL_IRRIGATION_CHECK",
      severity: "caution",
      metricValue: `${past7dRainMm.toFixed(1)} mm / 7d`,
      category: "irrigation"
    });
  }

  return advisories;
}

export async function fetchOpenMeteoWeather(latitude, longitude, name = "Selected location") {
  const key = `${Number(latitude).toFixed(3)},${Number(longitude).toFixed(3)}`;
  const cached = cacheGet(weatherCache, key, 10 * 60 * 1000);
  if (cached) return { ...cached, location: { ...cached.location, name } };

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover",
    hourly:
      "temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,et0_fao_evapotranspiration,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,et0_fao_evapotranspiration,sunrise,sunset",
    past_days: "7",
    forecast_days: "7",
    timezone: "auto",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh"
  }).toString();

  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Weather service returned ${response.status}`);
  const data = await response.json();

  const dailyTime = data.daily?.time || [];
  const todayStr = data.current?.time ? data.current.time.slice(0, 10) : new Date().toISOString().slice(0, 10);
  let todayIdx = dailyTime.findIndex((d) => d >= todayStr);
  if (todayIdx < 0) todayIdx = Math.max(0, dailyTime.length - 7);

  // Split past 7 days vs upcoming 7 days (keeping backward-compatible `daily` containing the 7 forecast days!)
  const pastDailySlice = {
    time: dailyTime.slice(0, todayIdx),
    precipitation_sum: (data.daily?.precipitation_sum || []).slice(0, todayIdx),
    temperature_2m_max: (data.daily?.temperature_2m_max || []).slice(0, todayIdx),
    temperature_2m_min: (data.daily?.temperature_2m_min || []).slice(0, todayIdx)
  };
  const pastRainfall7dMm = Number(
    pastDailySlice.precipitation_sum.reduce((acc, v) => acc + Number(v || 0), 0).toFixed(1)
  );

  const forecastDaily = {};
  for (const [field, arr] of Object.entries(data.daily || {})) {
    if (Array.isArray(arr)) forecastDaily[field] = arr.slice(todayIdx, todayIdx + 7);
  }

  // Find current hour index in hourly array
  const hourlyTime = data.hourly?.time || [];
  const currentHourPrefix = data.current?.time ? data.current.time.slice(0, 13) : todayStr;
  let hourIdx = hourlyTime.findIndex((t) => t.startsWith(currentHourPrefix));
  if (hourIdx < 0) hourIdx = Math.max(0, hourlyTime.length - 48);

  const hourly24 = {
    time: hourlyTime.slice(hourIdx, hourIdx + 24),
    temperature_2m: (data.hourly?.temperature_2m || []).slice(hourIdx, hourIdx + 24),
    relative_humidity_2m: (data.hourly?.relative_humidity_2m || []).slice(hourIdx, hourIdx + 24),
    precipitation_probability: (data.hourly?.precipitation_probability || []).slice(hourIdx, hourIdx + 24),
    precipitation: (data.hourly?.precipitation || []).slice(hourIdx, hourIdx + 24),
    weather_code: (data.hourly?.weather_code || []).slice(hourIdx, hourIdx + 24),
    wind_speed_10m: (data.hourly?.wind_speed_10m || []).slice(hourIdx, hourIdx + 24),
    cloud_cover: (data.hourly?.cloud_cover || []).slice(hourIdx, hourIdx + 24)
  };

  const next48hRainMm = Number(
    (data.hourly?.precipitation || []).slice(hourIdx, hourIdx + 48).reduce((acc, v) => acc + Number(v || 0), 0).toFixed(1)
  );
  const next48hRainProbMax = Math.max(
    0,
    ...(data.hourly?.precipitation_probability || []).slice(hourIdx, hourIdx + 48).map((v) => Number(v || 0))
  );

  // Open-Meteo volumetric soil moisture (m3/m3, roughly 0.05 dry to 0.45 saturated -> convert cleanly to 0-100% saturation index)
  const sm01 = Number(data.hourly?.soil_moisture_0_to_1cm?.[hourIdx] ?? 0.2);
  const sm13 = Number(data.hourly?.soil_moisture_1_to_3cm?.[hourIdx] ?? 0.22);
  const sm39 = Number(data.hourly?.soil_moisture_3_to_9cm?.[hourIdx] ?? 0.24);
  const sm927 = Number(data.hourly?.soil_moisture_9_to_27cm?.[hourIdx] ?? 0.25);
  const toRelativePct = (vwc) => Math.max(0, Math.min(100, Math.round((vwc / 0.45) * 100)));
  const rootZoneWeightedVwc = 0.15 * sm01 + 0.2 * sm13 + 0.3 * sm39 + 0.35 * sm927;

  const soilMoisture = {
    source: "Open-Meteo Weather Model Estimate",
    isPhysicalSensor: false,
    timestamp: hourlyTime[hourIdx] || data.current?.time,
    surface0to1cmVwc: Number(sm01.toFixed(3)),
    layer1to3cmVwc: Number(sm13.toFixed(3)),
    layer3to9cmVwc: Number(sm39.toFixed(3)),
    root9to27cmVwc: Number(sm927.toFixed(3)),
    estimatedRelativeMoisturePct: toRelativePct(rootZoneWeightedVwc)
  };

  const et0Today = Number(forecastDaily.et0_fao_evapotranspiration?.[0] ?? 4.0);
  const advisories = buildWeatherAdvisories(data, pastRainfall7dMm, next48hRainMm);

  const result = {
    location: { name, latitude, longitude, timezone: data.timezone || "auto" },
    current: data.current,
    currentUnits: data.current_units,
    daily: forecastDaily,
    dailyUnits: data.daily_units,
    hourly: hourly24,
    past7Days: {
      rainfallMm: pastRainfall7dMm,
      daily: pastDailySlice
    },
    next48Hours: {
      rainfallMm: next48hRainMm,
      maxProbabilityPct: next48hRainProbMax
    },
    et0DailyMm: Number(et0Today.toFixed(2)),
    soilMoisture,
    advisories,
    provider: "Open-Meteo"
  };

  cacheSet(weatherCache, key, result);
  return result;
}

export async function fetchNasaSoilMoisture(latitude, longitude) {
  const key = `${Number(latitude).toFixed(2)},${Number(longitude).toFixed(2)}`;
  const cached = cacheGet(nasaCache, key, 60 * 60 * 1000);
  if (cached) return cached;

  const end = new Date();
  const start = new Date(end.getTime() - 14 * 24 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");

  let powerData = null;
  let powerError = null;
  try {
    const powerUrl = new URL("https://power.larc.nasa.gov/api/temporal/daily/point");
    powerUrl.search = new URLSearchParams({
      parameters: "GWETTOP,GWETROOT,PRECTOTCORR",
      community: "AG",
      longitude: String(Number(longitude).toFixed(4)),
      latitude: String(Number(latitude).toFixed(4)),
      start: fmt(start),
      end: fmt(end),
      format: "JSON",
      "time-standard": "UTC"
    }).toString();

    const resp = await fetch(powerUrl, { signal: AbortSignal.timeout(10000) });
    if (!resp.ok) throw new Error(`NASA POWER HTTP ${resp.status}`);
    const json = await resp.json();
    const params = json?.properties?.parameter || {};
    const topMap = params.GWETTOP || {};
    const rootMap = params.GWETROOT || {};
    const rainMap = params.PRECTOTCORR || {};

    const validDates = Object.keys(topMap)
      .filter((k) => Number(topMap[k]) >= 0 && Number(topMap[k]) <= 1)
      .sort();

    if (validDates.length > 0) {
      const latestDate = validDates[validDates.length - 1];
      powerData = {
        available: true,
        source: "NASA POWER Agroclimatology (GMAO MERRA-2 satellite-assimilated 0.5°×0.625° grid)",
        isPhysicalSensor: false,
        latestDate: `${latestDate.slice(0, 4)}-${latestDate.slice(4, 6)}-${latestDate.slice(6, 8)}`,
        surfaceWetness0to5cmPct: Math.round(Number(topMap[latestDate]) * 100),
        rootZoneWetness10to100cmPct:
          Number(rootMap[latestDate]) >= 0 ? Math.round(Number(rootMap[latestDate]) * 100) : null,
        latestPrecipMm: Number(rainMap[latestDate]) >= 0 ? Number(rainMap[latestDate]) : null
      };
    }
  } catch (err) {
    powerError = err.message;
  }

  let smapMetadata = null;
  try {
    const cmrUrl = new URL("https://cmr.earthdata.nasa.gov/search/granules.json");
    cmrUrl.search = new URLSearchParams({
      short_name: "SPL4SMGP",
      version: "008",
      point: `${Number(longitude).toFixed(2)},${Number(latitude).toFixed(2)}`,
      sort_key: "-start_date",
      page_size: "1"
    }).toString();
    const cmrResp = await fetch(cmrUrl, { signal: AbortSignal.timeout(7000) });
    if (cmrResp.ok) {
      const cmrJson = await cmrResp.json();
      const entry = cmrJson?.feed?.entry?.[0];
      if (entry) {
        smapMetadata = {
          dataset: "NASA SMAP L4 Global Soil Moisture (SPL4SMGP v008)",
          latestGranuleId: entry.title,
          updated: entry.time_end || entry.updated,
          earthdataTokenConfigured: Boolean(process.env.NASA_EARTHDATA_TOKEN)
        };
      }
    }
  } catch {
    // Non-fatal metadata enrichment
  }

  const out = {
    power: powerData || { available: false, error: powerError || "No recent NASA POWER values" },
    smapCmr: smapMetadata
  };
  cacheSet(nasaCache, key, out);
  return out;
}

// Weather location search uses Open-Meteo's public geocoding endpoint.
router.get("/search", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length < 2) {
    return res.status(400).json({ message: "Enter at least two letters to search for a place." });
  }
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({ name: query, count: "8", language: "en", format: "json" }).toString();
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`Geocoding service returned ${response.status}`);
    const data = await response.json();
    const results = (data.results || []).map((place) => ({
      id: place.id,
      name: place.name,
      admin1: place.admin1 || "",
      country: place.country || "",
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone || "auto"
    }));
    res.json(results);
  } catch (error) {
    console.error("Weather location search error:", error.message);
    res.status(502).json({
      message: "Could not search for that location. Check your internet connection and try again."
    });
  }
});

router.get("/nasa-soil", async (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({ message: "Valid latitude and longitude are required." });
  }
  const nasa = await fetchNasaSoilMoisture(latitude, longitude);
  res.json(nasa);
});

router.get("/", async (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);
  const name = typeof req.query.name === "string" ? req.query.name.slice(0, 100) : "Selected location";
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({ message: "Valid latitude and longitude are required." });
  }
  try {
    const weather = await fetchOpenMeteoWeather(latitude, longitude, name);
    res.json(weather);
  } catch (error) {
    console.error("Weather request error:", error.message);
    res.status(502).json({ message: "Weather data is temporarily unavailable. Please try again." });
  }
});

export default router;
