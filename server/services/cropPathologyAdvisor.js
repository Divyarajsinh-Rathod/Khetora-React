import { findCropByName } from "../data/cropsCatalog.js";
import { localizeCropName, localizePlantPart } from "../data/multilingualNames.js";
import { getPathologyLocale, translateDiseaseName } from "../data/pathologyI18n.js";

function pickMatchingConditionName(pattern, cropInfo, lang) {
  const diseases = cropInfo?.commonDiseases || [];
  const pests = cropInfo?.commonPests || [];
  let engMatch = "";
  if (pattern === "PALE_POWDERY_SURFACE") {
    engMatch = diseases.find((d) => /mildew|powdery/i.test(d)) || "Powdery Mildew";
  } else if (pattern === "RUST_LIKE_DISCOLORATION") {
    engMatch = diseases.find((d) => /rust/i.test(d)) || diseases[0] || "";
  } else if (pattern === "NECROTIC_SPOTS_OR_BLIGHT") {
    engMatch = diseases.find((d) => /blight|spot|blast|black spot|anthracnose|rot|tikka/i.test(d)) || diseases[0] || "";
  } else if (pattern === "CHLOROSIS_YELLOWING") {
    engMatch = diseases.find((d) => /curl|mosaic|yellow|blb|bacterial/i.test(d)) || pests[0] || "";
  } else {
    engMatch = diseases[0] || pests[0] || "";
  }
  return translateDiseaseName(engMatch, lang);
}

function resolveCategory(pattern, engDiseases = []) {
  if (pattern === "APPEARS_HEALTHY") return "healthy";
  if (pattern === "PALE_POWDERY_SURFACE" || pattern === "RUST_LIKE_DISCOLORATION") return "fungal";
  if (pattern === "NECROTIC_SPOTS_OR_BLIGHT") {
    const first = String(engDiseases[0] || "");
    return /bacterial|canker/i.test(first) ? "bacterial" : "fungal";
  }
  if (pattern === "CHLOROSIS_YELLOWING") {
    return engDiseases.some((d) => /curl|mosaic/i.test(d)) ? "viral" : "nutrient_deficiency";
  }
  return "uncertain";
}

function buildLocalizedSymptoms(cv, loc, partLabel) {
  const lines = [
    loc.sym.inspected(partLabel, cv.foliage_coverage_pct ?? 0, cv.sharpness_laplacian ?? 0),
    loc.sym.healthyGreen(cv.healthy_green_pct ?? 0)
  ];
  if ((cv.chlorosis_yellowing_pct ?? 0) >= 6) {
    lines.push(loc.sym.chlorosis(cv.chlorosis_yellowing_pct));
  }
  if ((cv.necrosis_browning_pct ?? 0) >= 4 || (cv.detected_lesion_regions ?? 0) >= 4) {
    lines.push(loc.sym.necrosis(cv.necrosis_browning_pct, cv.detected_lesion_regions, cv.large_blight_patches ?? 0));
  }
  if ((cv.pale_powdery_pct ?? 0) >= 5) {
    lines.push(loc.sym.powdery(cv.pale_powdery_pct));
  }
  if ((cv.rust_orange_pct ?? 0) >= 3) {
    lines.push(loc.sym.rust(cv.rust_orange_pct));
  }
  if ((cv.dark_sooty_pct ?? 0) >= 8) {
    lines.push(loc.sym.sooty(cv.dark_sooty_pct));
  }
  if ((cv.tiny_stipple_count ?? 0) >= 15) {
    lines.push(loc.sym.stipple(cv.tiny_stipple_count));
  }
  return lines;
}

function evalField(val, cropName, arg2) {
  return typeof val === "function" ? val(cropName, arg2) : val;
}

/**
 * Builds a complete, honest, 100%-localized plant pathology report in the user's chosen language
 * across all 10 supported Indian languages, combining OpenCV visual telemetry and ICAR crop data.
 */
export function buildCropPathologyReport({ cvResult, cropHint, plantPart = "leaves", lang = "en", visionError = null }) {
  const cv = cvResult.cv_metrics || {};
  const pattern = cvResult.visual_pattern_code || "MILD_VISUAL_STRESS";
  const matchScore = cvResult.visual_match_score ?? 0.62;
  const severity = cvResult.preliminary_severity || "uncertain";
  const cropInfo = cropHint ? findCropByName(cropHint) : null;
  const loc = getPathologyLocale(lang);

  const localCrop = localizeCropName(cropInfo || cropHint, lang);
  const identifiedPlant = cropInfo
    ? (lang === "en" ? `${cropInfo.name} (${cropInfo.botanicalName})` : `${localCrop} (${cropInfo.botanicalName})`)
    : localCrop;
  const partLabel = localizePlantPart(plantPart, lang);

  const visibleSymptoms = buildLocalizedSymptoms(cv, loc, partLabel);
  const tpl = loc.patterns[pattern] || loc.patterns.MILD_VISUAL_STRESS;
  const matchedDisease = pickMatchingConditionName(pattern, cropInfo, lang);

  const conditionName = evalField(tpl.title, localCrop, matchedDisease);
  const possibleCauses = evalField(
    tpl.causes,
    localCrop,
    pattern === "APPEARS_HEALTHY" ? partLabel : matchedDisease
  );
  const recommendedTreatment = evalField(tpl.treatment, localCrop, matchedDisease);
  const preventiveMeasures = [...evalField(tpl.prevention, localCrop, matchedDisease)];
  if (lang === "en" && cropInfo?.waterNeed && pattern !== "UNCLEAR_PHOTO") {
    preventiveMeasures.unshift(`Water balance for ${localCrop}: ${cropInfo.waterNeed}`);
  }
  const organicOptions = evalField(tpl.organic, localCrop, matchedDisease);
  const chemicalOptions = evalField(tpl.chemical, localCrop, matchedDisease);

  const isUnclear = pattern === "UNCLEAR_PHOTO";
  const isHealthy = pattern === "APPEARS_HEALTHY";

  return {
    ok: true,
    mode: "crop_aware_cv_pathology",
    language: lang,
    cropHint: localCrop,
    plantPart,
    cvMetrics: cv,
    onnxPrediction: null,
    isInconclusive: isUnclear,
    identifiedPlant,
    conditionName,
    visualPatternCode: pattern,
    category: resolveCategory(pattern, cropInfo?.commonDiseases),
    confidence: matchScore,
    severity: isUnclear ? "uncertain" : (isHealthy ? "low" : severity),
    visibleSymptoms,
    possibleCauses,
    recommendedTreatment,
    preventiveMeasures,
    organicOptions,
    chemicalOptions,
    pesticideSafetyPrecautions: loc.safety,
    whenToConsultExpert: loc.expert,
    limitations: loc.prefixNote,
    visionError,
    sources: [
      loc.sourceCv,
      cropInfo?.source && lang === "en"
        ? `${cropInfo.source.name} (${cropInfo.source.url})`
        : loc.sourceIcar
    ]
  };
}
