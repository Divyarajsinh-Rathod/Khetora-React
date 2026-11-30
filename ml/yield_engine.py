"""
AI Crop Yield Prediction Inference Engine.
Uses the trained RidgeRegression/RandomForest yield model (yield_model.joblib)
and coverage registry (yield_coverage.json) built from 226,709 cleaned Indian
Ministry of Agriculture district-wise historical records (1997-2015).
"""

from __future__ import annotations

import json
import math
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

MODELS_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODELS_DIR / "yield_model.joblib"
COVERAGE_PATH = MODELS_DIR / "yield_coverage.json"
METRICS_PATH = MODELS_DIR / "yield_metrics.json"

ACRE_TO_HECTARE = 0.40468564224
HECTARE_TO_ACRE = 2.47105381

# Typical crop durations (days from sowing/transplanting to maturity) for harvest window estimation
CROP_DURATION_DAYS = {
    "Rice": (110, 140),
    "Paddy": (110, 140),
    "Wheat": (115, 145),
    "Maize": (95, 115),
    "Bajra": (75, 95),
    "Jowar": (100, 125),
    "Ragi": (100, 120),
    "Chickpea (Chana)": (105, 125),
    "Pigeon Pea (Tur/Arhar)": (140, 180),
    "Green Gram (Moong)": (60, 75),
    "Black Gram (Urad)": (70, 90),
    "Groundnut": (100, 125),
    "Soybean": (95, 115),
    "Mustard": (110, 140),
    "Cotton": (150, 180),
    "Sugarcane": (300, 365),
    "Tomato": (75, 105),
    "Chilli": (90, 130),
    "Brinjal": (90, 120),
    "Potato": (85, 115),
    "Onion": (100, 130),
    "Okra (Bhindi)": (55, 80),
    "Cabbage": (80, 110),
    "Cauliflower": (85, 115),
    "Banana": (300, 365),
    "Mango": (110, 140),
    "Papaya": (240, 300),
    "Turmeric": (210, 270),
    "Ginger (Dry)": (210, 250),
    "Garlic": (120, 150),
    "Coriander": (85, 110),
    "Sunflower": (85, 105),
    "Sesamum": (80, 100),
    "Watermelon": (75, 95),
}

INPUT_ALIAS_MAP = {
    "chilli": "Chilli",
    "chillies": "Chilli",
    "dry chillies": "Chilli",
    "cotton": "Cotton",
    "paddy": "Rice",
    "gram": "Chickpea (Chana)",
    "chana": "Chickpea (Chana)",
    "arhar": "Pigeon Pea (Tur/Arhar)",
    "tur": "Pigeon Pea (Tur/Arhar)",
    "moong": "Green Gram (Moong)",
    "urad": "Black Gram (Urad)",
    "mustard": "Mustard",
    "soyabean": "Soybean",
    "bhindi": "Okra (Bhindi)",
    "okra": "Okra (Bhindi)",
    "pomegranate": "Pomegranate",
    "watermelon": "Watermelon",
    "ginger": "Ginger (Dry)",
}


def resolve_crop_name(raw_crop: str, valid_crops: list[str]) -> str:
    cleaned = raw_crop.strip()
    if cleaned in valid_crops:
        return cleaned
    lower = cleaned.lower()
    if lower in INPUT_ALIAS_MAP and INPUT_ALIAS_MAP[lower] in valid_crops:
        return INPUT_ALIAS_MAP[lower]
    for vc in valid_crops:
        if vc.lower() == lower:
            return vc
    return cleaned


class YieldEngine:
    def __init__(self) -> None:
        self.bundle = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None
        self.coverage = json.loads(COVERAGE_PATH.read_text(encoding="utf-8")) if COVERAGE_PATH.exists() else None
        self.metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8")) if METRICS_PATH.exists() else None

    def status(self) -> dict[str, Any]:
        return {
            "model_loaded": self.bundle is not None,
            "selected_model": self.bundle.get("model_name") if self.bundle else None,
            "supported_states_count": len(self.coverage.get("states", [])) if self.coverage else 0,
            "supported_crops_count": len(self.coverage.get("crops", [])) if self.coverage else 0,
            "held_out_test_metrics": self.metrics.get("held_out_test_metrics") if self.metrics else None,
        }

    def get_options(self) -> dict[str, Any]:
        if not self.coverage:
            return {"states": [], "districts_by_state": {}, "crops": [], "seasons_by_crop": {}}
        return {
            "states": self.coverage["states"],
            "districts_by_state": self.coverage["districts_by_state"],
            "crops": self.coverage["crops"],
            "seasons_by_crop": self.coverage["seasons_by_crop"],
            "district_crops": {
                st: {dist: sorted(crops.keys()) for dist, crops in dists.items()}
                for st, dists in self.coverage["district_crop_stats"].items()
            },
        }

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        if self.bundle is None or self.coverage is None:
            return {"ok": False, "error": "Yield model artifact is missing. Run ml/train_yield_model.py."}

        raw_crop = str(payload.get("crop") or "").strip()
        state = str(payload.get("state") or "").strip()
        district = str(payload.get("district") or "").strip()
        season = str(payload.get("season") or "Kharif").strip()
        area_val = float(payload.get("area") or 1.0)
        area_unit = str(payload.get("area_unit") or "acre").strip().lower()
        soil_type = str(payload.get("soil_type") or "Loamy").strip()
        irrigation_method = str(payload.get("irrigation_method") or "canal_or_borewell").strip()
        growth_stage = str(payload.get("growth_stage") or "mid").strip()
        sowing_date = str(payload.get("sowing_date") or "").strip()
        fertiliser_used = str(payload.get("fertiliser_info") or "").strip()

        if area_val <= 0:
            return {"ok": False, "error": "Land area must be greater than zero."}

        crop = resolve_crop_name(raw_crop, self.coverage["crops"])
        area_ha = area_val * ACRE_TO_HECTARE if area_unit == "acre" else area_val

        # Strict coverage check: only predict when crop + state/district has real historical support
        dist_stats = self.coverage["district_crop_stats"].get(state, {}).get(district, {}).get(crop)
        state_stats = self.coverage["state_crop_stats"].get(state, {}).get(crop)

        if not dist_stats and not state_stats:
            supported_for_district = sorted(
                self.coverage["district_crop_stats"].get(state, {}).get(district, {}).keys()
            )[:12]
            supported_for_state = sorted(self.coverage["state_crop_stats"].get(state, {}).keys())[:12]
            return {
                "ok": True,
                "supported": False,
                "crop": raw_crop or crop,
                "state": state,
                "district": district,
                "reason_code": "UNSUPPORTED_CROP_REGION",
                "supported_crops_in_district": supported_for_district,
                "supported_crops_in_state": supported_for_state,
            }

        priors = self.bundle["priors"]
        c_info = priors["crop_stats"].get(crop, {"crop_median": priors["global_median"]})
        c_med = float(c_info["crop_median"])
        sc_info = priors["state_crop_stats"].get((state, crop))
        sc_med = float(sc_info["sc_median"]) if sc_info else c_med
        dc_info = priors["dist_crop_stats"].get((state, district, crop))
        if dc_info:
            w = dc_info["dc_n"] / (dc_info["dc_n"] + 3.0)
            dc_med = float(w * dc_info["dc_median"] + (1.0 - w) * sc_med)
            support_count = int(dc_info["dc_n"])
            p25 = float(dc_info["dc_p25"])
            p75 = float(dc_info["dc_p75"])
            support_level = "district"
        else:
            dc_med = sc_med
            support_count = int(sc_info["sc_n"]) if sc_info else 0
            p25 = round(sc_med * 0.78, 3)
            p75 = round(sc_med * 1.22, 3)
            support_level = "state_fallback"

        # Match season or pick crop's primary trained season
        valid_seasons = self.coverage["seasons_by_crop"].get(crop, [season])
        matched_season = season if season in valid_seasons else valid_seasons[0]
        dcs_info = priors["dist_season_stats"].get((state, district, crop, matched_season))
        dcs_med = float(dcs_info["dcs_median"]) if dcs_info else dc_med

        X_in = pd.DataFrame([{
            "State_Name": state,
            "District_Name": district,
            "Season": matched_season,
            "Crop": crop,
            "Log_Area": float(np.log1p(area_ha)),
            "Crop_Year": 2015,
            "Log_Crop_Prior": float(np.log1p(c_med)),
            "Log_StateCrop_Prior": float(np.log1p(sc_med)),
            "Log_DistCrop_Prior": float(np.log1p(dc_med)),
            "Log_DistSeason_Prior": float(np.log1p(dcs_med)),
            "Hist_Support_Count": support_count,
        }])

        pred_log = float(np.clip(self.bundle["pipeline"].predict(X_in)[0], 0.0, 6.0))
        base_yield_ha = float(np.expm1(pred_log))

        # Transparent post-model agronomic context factor (bounded, documented, never opaque)
        factor = 1.0
        if irrigation_method == "drip_or_sprinkler":
            factor += 0.06
        elif irrigation_method == "rainfed":
            factor -= 0.08
        if fertiliser_used.lower() in ("soil_test_balanced", "balanced_npk_organic"):
            factor += 0.04
        elif fertiliser_used.lower() in ("none", "unfertilised"):
            factor -= 0.06

        central_yield_ha = round(max(0.05, base_yield_ha * factor), 2)
        low_yield_ha = round(max(0.03, min(central_yield_ha * 0.85, p25 * factor)), 2)
        high_yield_ha = round(max(central_yield_ha * 1.15, p75 * factor), 2)

        central_yield_acre = round(central_yield_ha / HECTARE_TO_ACRE, 2)
        low_yield_acre = round(low_yield_ha / HECTARE_TO_ACRE, 2)
        high_yield_acre = round(high_yield_ha / HECTARE_TO_ACRE, 2)

        prod_low_t = round(low_yield_ha * area_ha, 2)
        prod_mid_t = round(central_yield_ha * area_ha, 2)
        prod_high_t = round(high_yield_ha * area_ha, 2)

        # Harvest window calculation from sowing date
        harvest_window = None
        min_days, max_days = CROP_DURATION_DAYS.get(crop, (95, 130))
        if sowing_date:
            try:
                sow_dt = datetime.strptime(sowing_date, "%Y-%m-%d")
                h_start = (sow_dt + timedelta(days=min_days)).strftime("%Y-%m-%d")
                h_end = (sow_dt + timedelta(days=max_days)).strftime("%Y-%m-%d")
                harvest_window = {
                    "sowing_date": sowing_date,
                    "estimated_start": h_start,
                    "estimated_end": h_end,
                    "duration_days_range": f"{min_days}-{max_days}",
                }
            except ValueError:
                harvest_window = None

        per_crop_eval = self.metrics.get("held_out_test_metrics", {}).get("per_major_crop", {}).get(crop) if self.metrics else None
        overall_eval = self.metrics.get("held_out_test_metrics", {}).get("tonnes_per_ha") if self.metrics else None

        return {
            "ok": True,
            "supported": True,
            "crop": crop,
            "state": state,
            "district": district,
            "season": matched_season,
            "season_matched": matched_season == season,
            "support_level": support_level,
            "historical_records_count": support_count,
            "area_hectares": round(area_ha, 2),
            "area_acres": round(area_ha * HECTARE_TO_ACRE, 2),
            "yield_per_hectare_tonnes": {"low": low_yield_ha, "estimate": central_yield_ha, "high": high_yield_ha},
            "yield_per_acre_tonnes": {"low": low_yield_acre, "estimate": central_yield_acre, "high": high_yield_acre},
            "estimated_production_tonnes": {"low": prod_low_t, "estimate": prod_mid_t, "high": prod_high_t},
            "estimated_production_quintals": {
                "low": round(prod_low_t * 10, 1),
                "estimate": round(prod_mid_t * 10, 1),
                "high": round(prod_high_t * 10, 1),
            },
            "harvest_window": harvest_window,
            "context_inputs": {
                "soil_type": soil_type,
                "irrigation_method": irrigation_method,
                "growth_stage": growth_stage,
                "fertiliser_info": fertiliser_used or "unspecified",
            },
            "model_evaluation": {
                "model_name": self.bundle.get("model_name"),
                "overall_test_metrics": overall_eval,
                "crop_specific_test_metrics": per_crop_eval,
            },
        }
