"""
Smart Irrigation Advisor Inference Engine.
Combines live Open-Meteo weather + modelled soil moisture + ET0, NASA POWER
satellite-assimilated soil wetness (GWETTOP/GWETROOT), FAO-56 crop/soil water
balance, and our trained GradientBoostingClassifier (irrigation_advisor_model.joblib).
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np

MODELS_DIR = Path(__file__).resolve().parent / "models"
ADVISOR_PATH = MODELS_DIR / "irrigation_advisor_model.joblib"
METRICS_PATH = MODELS_DIR / "irrigation_metrics.json"

SOIL_PROPS = {
    "Sandy": {"awc_index": 0.65, "drainage_factor": 1.25, "field_capacity_pct": 18, "wilting_pct": 8},
    "Red Laterite": {"awc_index": 0.80, "drainage_factor": 1.10, "field_capacity_pct": 24, "wilting_pct": 11},
    "Loamy": {"awc_index": 1.00, "drainage_factor": 1.00, "field_capacity_pct": 32, "wilting_pct": 14},
    "Alluvial": {"awc_index": 1.05, "drainage_factor": 0.95, "field_capacity_pct": 34, "wilting_pct": 15},
    "Clay": {"awc_index": 1.18, "drainage_factor": 0.78, "field_capacity_pct": 40, "wilting_pct": 20},
    "Black Cotton": {"awc_index": 1.22, "drainage_factor": 0.72, "field_capacity_pct": 42, "wilting_pct": 22},
}

DEFAULT_KC = {
    "initial": 0.50,
    "development": 0.80,
    "mid": 1.10,
    "late": 0.75,
}


class IrrigationEngine:
    def __init__(self) -> None:
        self.bundle = joblib.load(ADVISOR_PATH) if ADVISOR_PATH.exists() else None
        self.metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8")) if METRICS_PATH.exists() else None

    def status(self) -> dict[str, Any]:
        return {
            "model_loaded": self.bundle is not None,
            "selected_model": self.metrics.get("sensorless_weather_advisor", {}).get("selected_model") if self.metrics else None,
            "held_out_test_metrics": self.metrics.get("sensorless_weather_advisor", {}).get("held_out_test_metrics") if self.metrics else None,
            "empirical_sensor_benchmarks": self.metrics.get("empirical_sensor_benchmarks") if self.metrics else None,
        }

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        crop = str(payload.get("crop") or "Tomato").strip()
        soil_type = str(payload.get("soil_type") or "Loamy").strip()
        growth_stage = str(payload.get("growth_stage") or "mid").strip().lower()
        kc = float(payload.get("crop_kc") or DEFAULT_KC.get(growth_stage, 1.0))

        soil_cfg = SOIL_PROPS.get(soil_type, SOIL_PROPS["Loamy"])

        # Inputs from weather & satellite feeds (clearly differentiated in response!)
        om_moist_pct = float(payload.get("modelled_root_moisture_pct", 45.0))
        nasa_top = payload.get("nasa_gwettop_pct")
        nasa_root = payload.get("nasa_gwetroot_pct")
        nasa_top_val = float(nasa_top) if nasa_top is not None else om_moist_pct
        nasa_root_val = float(nasa_root) if nasa_root is not None else om_moist_pct

        rain_past_7d = float(payload.get("rain_past_7d_mm", 0.0))
        rain_next_48h = float(payload.get("rain_next_48h_mm", 0.0))
        rain_prob_48h = float(payload.get("rain_prob_max_48h", 0.0))
        et0_daily = float(payload.get("et0_daily_mm", 4.2))
        temp_max = float(payload.get("temp_max_c", 31.0))
        humidity = float(payload.get("humidity_pct", 55.0))
        wind_kmh = float(payload.get("wind_kmh", 10.0))

        # Weighted moisture index blending Open-Meteo depth layers + NASA POWER regional wetness
        if nasa_top is not None and nasa_root is not None:
            composite_moist = 0.55 * om_moist_pct + 0.25 * nasa_root_val + 0.20 * nasa_top_val
        else:
            composite_moist = om_moist_pct

        features = np.array([[
            om_moist_pct,
            nasa_top_val,
            nasa_root_val,
            rain_past_7d,
            rain_next_48h,
            rain_prob_48h,
            et0_daily,
            temp_max,
            humidity,
            wind_kmh,
            kc,
            soil_cfg["awc_index"],
            soil_cfg["drainage_factor"],
        ]], dtype=float)

        if self.bundle is None:
            return {"ok": False, "error": "Irrigation ML model artifact is missing. Run ml/train_irrigation_model.py."}

        clf = self.bundle["model"]
        labels = self.bundle["labels"]
        probs = clf.predict_proba(features)[0]
        pred_idx = int(np.argmax(probs))
        priority_code = labels[pred_idx]
        confidence = round(float(probs[pred_idx]), 3)

        etc_daily = round(et0_daily * kc, 2)
        water_stress_risk = (
            "high" if priority_code == "HIGH_URGENT"
            else "moderate" if priority_code == "MODERATE_SOON"
            else "low"
        )

        # Only estimate water-depth range if area and soil_type were explicitly supplied
        area_acres = payload.get("area_acres")
        has_sufficient_field_info = bool(crop and soil_type and growth_stage and area_acres and float(area_acres) > 0)

        return {
            "ok": True,
            "crop": crop,
            "soil_type": soil_type,
            "growth_stage": growth_stage,
            "crop_kc_used": kc,
            "priority_code": priority_code,
            "irrigation_needed": priority_code in ("MODERATE_SOON", "HIGH_URGENT"),
            "water_stress_risk": water_stress_risk,
            "confidence": confidence,
            "class_probabilities": {labels[i]: round(float(probs[i]), 3) for i in range(len(labels))},
            "estimated_soil_moisture_pct": round(composite_moist, 1),
            "crop_evapotranspiration_mm_day": etc_daily,
            "has_sufficient_field_info": has_sufficient_field_info,
            "measurements_vs_estimates": {
                "physical_sensor_reading": None,
                "open_meteo_modelled_moisture_pct": round(om_moist_pct, 1),
                "nasa_power_surface_wetness_pct": round(float(nasa_top), 1) if nasa_top is not None else None,
                "nasa_power_root_wetness_pct": round(float(nasa_root), 1) if nasa_root is not None else None,
                "ml_composite_estimate_pct": round(composite_moist, 1),
            },
            "model_info": {
                "algorithm": self.metrics.get("sensorless_weather_advisor", {}).get("selected_model") if self.metrics else "GradientBoostingClassifier",
                "held_out_accuracy": self.metrics.get("sensorless_weather_advisor", {}).get("held_out_test_metrics", {}).get("accuracy") if self.metrics else None,
                "is_prototype_sensorless": True,
            },
        }
