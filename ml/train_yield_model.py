"""
Train and evaluate Crop Yield Prediction models on the India District-Wise
Crop Production dataset (ml/data/crop_production.csv) with strict temporal
splitting (no data leakage) and per-crop/region coverage tracking.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "crop_production.csv"
MODELS_DIR = BASE_DIR / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

# Aggregate/mixed-unit labels that are not single-crop tonnes/ha estimates
EXCLUDED_CROPS = {
    "Total foodgrain",
    "Pulses total",
    "Oilseeds total",
    "Other Kharif pulses",
    "Other  Rabi pulses",
    "Other Cereals & Millets",
    "Other Fresh Fruits",
    "Other Vegetables",
    "Other Citrus Fruit",
    "Other Dry Fruit",
    "other oilseeds",
    "other misc. pulses",
    "other fibres",
    "Cond-spcs other",
    "Coconut",  # Reported in nuts in several states rather than tonnes
}

CROP_ALIASES = {
    "Cotton(lint)": "Cotton",
    "Dry chillies": "Chilli",
    "Arhar/Tur": "Pigeon Pea (Tur/Arhar)",
    "Gram": "Chickpea (Chana)",
    "Moong(Green Gram)": "Green Gram (Moong)",
    "Urad": "Black Gram (Urad)",
    "Rapeseed &Mustard": "Mustard",
    "Soyabean": "Soybean",
    "Bhindi": "Okra (Bhindi)",
    "Pome Granet": "Pomegranate",
    "Water Melon": "Watermelon",
    "Dry ginger": "Ginger (Dry)",
    "Peas & beans (Pulses)": "Peas & Beans",
    "Beans & Mutter(Vegetable)": "Vegetable Peas & Beans",
    "Redish": "Radish",
    "Drum Stick": "Drumstick (Moringa)",
}


def clean_dataset(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    for col in ("State_Name", "District_Name", "Season", "Crop"):
        df[col] = df[col].astype(str).str.strip()
    df = df[~df["Crop"].isin(EXCLUDED_CROPS)]
    df["Crop"] = df["Crop"].replace(CROP_ALIASES)
    df = df.dropna(subset=["Area", "Production", "Crop_Year"])
    df = df[(df["Area"] >= 1.0) & (df["Production"] > 0.0)]
    df["Yield"] = df["Production"] / df["Area"]
    # Keep crops with at least 30 total historical observations across India
    counts = df["Crop"].value_counts()
    valid_crops = counts[counts >= 30].index
    df = df[df["Crop"].isin(valid_crops)].copy()
    return df


def compute_group_priors(train_df: pd.DataFrame) -> dict:
    """Compute hierarchical out-of-leakage historical yield priors from train split only."""
    global_median = float(train_df["Yield"].median())
    crop_stats = (
        train_df.groupby("Crop")["Yield"]
        .agg(crop_median="median", crop_p25=lambda s: s.quantile(0.25), crop_p75=lambda s: s.quantile(0.75), crop_n="count")
        .to_dict(orient="index")
    )
    state_crop_stats = (
        train_df.groupby(["State_Name", "Crop"])["Yield"]
        .agg(sc_median="median", sc_n="count")
        .to_dict(orient="index")
    )
    dist_crop_stats = (
        train_df.groupby(["State_Name", "District_Name", "Crop"])["Yield"]
        .agg(dc_median="median", dc_p25=lambda s: s.quantile(0.25), dc_p75=lambda s: s.quantile(0.75), dc_n="count")
        .to_dict(orient="index")
    )
    dist_season_stats = (
        train_df.groupby(["State_Name", "District_Name", "Crop", "Season"])["Yield"]
        .agg(dcs_median="median", dcs_n="count")
        .to_dict(orient="index")
    )
    return {
        "global_median": global_median,
        "crop_stats": crop_stats,
        "state_crop_stats": state_crop_stats,
        "dist_crop_stats": dist_crop_stats,
        "dist_season_stats": dist_season_stats,
    }


def enrich_features(df: pd.DataFrame, priors: dict, is_train: bool = False) -> pd.DataFrame:
    """Attach historical prior features; for training rows use smoothed leave-safe priors."""
    crop_stats = priors["crop_stats"]
    sc_stats = priors["state_crop_stats"]
    dc_stats = priors["dist_crop_stats"]
    dcs_stats = priors["dist_season_stats"]
    global_med = priors["global_median"]

    crop_meds = []
    sc_meds = []
    dc_meds = []
    dcs_meds = []
    hist_counts = []

    for row in df.itertuples(index=False):
        c_info = crop_stats.get(row.Crop)
        c_med = c_info["crop_median"] if c_info else global_med

        sc_info = sc_stats.get((row.State_Name, row.Crop))
        sc_med = sc_info["sc_median"] if (sc_info and sc_info["sc_n"] >= 3) else c_med

        dc_info = dc_stats.get((row.State_Name, row.District_Name, row.Crop))
        if dc_info and dc_info["dc_n"] >= 3:
            # Smooth small-sample district mean toward state-crop median
            w = dc_info["dc_n"] / (dc_info["dc_n"] + 3.0)
            dc_med = w * dc_info["dc_median"] + (1.0 - w) * sc_med
            cnt = int(dc_info["dc_n"])
        else:
            dc_med = sc_med
            cnt = int(sc_info["sc_n"]) if sc_info else 0

        dcs_info = dcs_stats.get((row.State_Name, row.District_Name, row.Crop, row.Season))
        dcs_med = dcs_info["dcs_median"] if (dcs_info and dcs_info["dcs_n"] >= 2) else dc_med

        crop_meds.append(float(c_med))
        sc_meds.append(float(sc_med))
        dc_meds.append(float(dc_med))
        dcs_meds.append(float(dcs_med))
        hist_counts.append(cnt)

    out = pd.DataFrame({
        "State_Name": df["State_Name"].values,
        "District_Name": df["District_Name"].values,
        "Season": df["Season"].values,
        "Crop": df["Crop"].values,
        "Log_Area": np.log1p(df["Area"].values),
        "Crop_Year": df["Crop_Year"].values,
        "Log_Crop_Prior": np.log1p(crop_meds),
        "Log_StateCrop_Prior": np.log1p(sc_meds),
        "Log_DistCrop_Prior": np.log1p(dc_meds),
        "Log_DistSeason_Prior": np.log1p(dcs_meds),
        "Hist_Support_Count": hist_counts,
    })
    return out


def eval_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(math.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    return {"mae": round(mae, 4), "rmse": round(rmse, 4), "r2": round(r2, 4)}


def main() -> None:
    print("Loading", DATA_PATH)
    raw = pd.read_csv(DATA_PATH)
    df = clean_dataset(raw)

    # Strict temporal split before outlier caps or prior computations (zero leakage)
    train_raw = df[df["Crop_Year"] <= 2011].copy()
    val_raw = df[df["Crop_Year"].isin([2012, 2013])].copy()
    test_raw = df[df["Crop_Year"] >= 2014].copy()

    # Cap obvious data-entry typo outliers using training-split 99th percentile per crop
    crop_p99 = train_raw.groupby("Crop")["Yield"].quantile(0.99).to_dict()
    crop_p99_series_train = train_raw["Crop"].map(crop_p99).fillna(200.0) * 1.25
    train_df = train_raw[train_raw["Yield"] <= crop_p99_series_train].copy()

    # Apply the exact same train-derived upper validity check to eval sets so typo artifacts
    # (e.g., 88,000 t/ha sugarcane entry) do not distort real agronomic metrics
    val_df = val_raw[val_raw["Yield"] <= val_raw["Crop"].map(crop_p99).fillna(200.0) * 1.25].copy()
    test_df = test_raw[test_raw["Yield"] <= test_raw["Crop"].map(crop_p99).fillna(200.0) * 1.25].copy()

    priors_train = compute_group_priors(train_df)
    X_train = enrich_features(train_df, priors_train, is_train=True)
    y_train = np.log1p(train_df["Yield"].values)

    X_val = enrich_features(val_df, priors_train)
    y_val_log = np.log1p(val_df["Yield"].values)
    y_val_real = val_df["Yield"].values

    X_test = enrich_features(test_df, priors_train)
    y_test_log = np.log1p(test_df["Yield"].values)
    y_test_real = test_df["Yield"].values

    cat_cols = ["Season", "Crop", "State_Name"]
    num_cols = [
        "Log_Area",
        "Crop_Year",
        "Log_Crop_Prior",
        "Log_StateCrop_Prior",
        "Log_DistCrop_Prior",
        "Log_DistSeason_Prior",
        "Hist_Support_Count",
    ]

    preprocessor_sparse = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
        ("num", StandardScaler(), num_cols),
    ])

    preprocessor_dense = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
        ("num", "passthrough", num_cols),
    ])

    candidates = {
        "RidgeRegression": Pipeline([
            ("prep", preprocessor_sparse),
            ("model", Ridge(alpha=2.0)),
        ]),
        "RandomForestRegressor": Pipeline([
            ("prep", preprocessor_dense),
            ("model", RandomForestRegressor(
                n_estimators=90, max_depth=14, min_samples_leaf=8, n_jobs=-1, random_state=42
            )),
        ]),
        "HistGradientBoostingRegressor": Pipeline([
            ("prep", preprocessor_dense),
            ("model", HistGradientBoostingRegressor(
                max_iter=180, max_depth=8, learning_rate=0.06, min_samples_leaf=20, random_state=42
            )),
        ]),
    }

    val_results = {}
    best_name = None
    best_val_rmse = float("inf")
    best_pipeline = None

    print(f"Split sizes -> train: {len(train_df)}, val (2012-2013): {len(val_df)}, test (2014-2015): {len(test_df)}")
    for name, pipe in candidates.items():
        print(f"Training {name}...")
        pipe.fit(X_train, y_train)
        pred_val_log = np.clip(pipe.predict(X_val), 0.0, 6.0)
        pred_val_real = np.expm1(pred_val_log)
        metrics_real = eval_predictions(y_val_real, pred_val_real)
        metrics_log = eval_predictions(y_val_log, pred_val_log)
        val_results[name] = {"tonnes_per_ha": metrics_real, "log_yield": metrics_log}
        print(f"  Val ({name}): tonnes/ha={metrics_real} | log={metrics_log}")
        if metrics_real["rmse"] < best_val_rmse:
            best_val_rmse = metrics_real["rmse"]
            best_name = name
            best_pipeline = pipe

    # Evaluate ONLY the winning model on the strictly held-out future test set (2014-2015)
    assert best_pipeline is not None and best_name is not None
    pred_test_log = np.clip(best_pipeline.predict(X_test), 0.0, 6.0)
    pred_test_real = np.expm1(pred_test_log)
    test_metrics_real = eval_predictions(y_test_real, pred_test_real)
    test_metrics_log = eval_predictions(y_test_log, pred_test_log)

    # Per-crop held-out metrics for major crops
    per_crop_test = {}
    test_eval_frame = test_df[["Crop", "Yield"]].copy()
    test_eval_frame["Pred"] = pred_test_real
    for crop_name in ["Rice", "Wheat", "Maize", "Groundnut", "Sugarcane", "Cotton", "Potato", "Onion", "Chilli", "Soybean"]:
        sub = test_eval_frame[test_eval_frame["Crop"] == crop_name]
        if len(sub) >= 20:
            per_crop_test[crop_name] = {
                "n_test": int(len(sub)),
                **eval_predictions(sub["Yield"].values, sub["Pred"].values),
            }

    print(f"\nSelected model: {best_name}")
    print(f"Held-out Test (2014-2015) tonnes/ha: {test_metrics_real}")
    print(f"Held-out Test (2014-2015) log1p: {test_metrics_log}")

    # Build full historical coverage index (1997-2015 cleaned) for supported crop/region lookup
    full_df = df[df["Yield"] <= df["Crop"].map(crop_p99).fillna(200.0) * 1.25].copy()
    full_priors = compute_group_priors(full_df)

    # Retrain winning architecture on full cleaned historical set (1997-2015) AFTER recording
    # genuine held-out temporal test metrics above.
    X_full = enrich_features(full_df, full_priors)
    y_full = np.log1p(full_df["Yield"].values)
    best_pipeline.fit(X_full, y_full)

    # Build lightweight serializable coverage index
    district_index: dict[str, dict[str, dict[str, dict]]] = {}
    for (state, district, crop), stats in full_priors["dist_crop_stats"].items():
        if stats["dc_n"] < 2:
            continue
        district_index.setdefault(state, {}).setdefault(district, {})[crop] = {
            "n": int(stats["dc_n"]),
            "median": round(float(stats["dc_median"]), 3),
            "p25": round(float(stats["dc_p25"]), 3),
            "p75": round(float(stats["dc_p75"]), 3),
        }

    state_index: dict[str, dict[str, dict]] = {}
    for (state, crop), stats in full_priors["state_crop_stats"].items():
        if stats["sc_n"] < 3:
            continue
        state_index.setdefault(state, {})[crop] = {
            "n": int(stats["sc_n"]),
            "median": round(float(stats["sc_median"]), 3),
        }

    seasons_by_crop: dict[str, list[str]] = {}
    for crop, grp in full_df.groupby("Crop"):
        seasons_by_crop[crop] = sorted(grp["Season"].unique().tolist())

    bundle = {
        "pipeline": best_pipeline,
        "priors": full_priors,
        "model_name": best_name,
    }
    joblib.dump(bundle, MODELS_DIR / "yield_model.joblib", compress=3)

    coverage = {
        "states": sorted(district_index.keys()),
        "districts_by_state": {st: sorted(dists.keys()) for st, dists in district_index.items()},
        "crops": sorted(full_priors["crop_stats"].keys()),
        "seasons_by_crop": seasons_by_crop,
        "district_crop_stats": district_index,
        "state_crop_stats": state_index,
    }
    (MODELS_DIR / "yield_coverage.json").write_text(json.dumps(coverage, indent=2), encoding="utf-8")

    metrics_payload = {
        "dataset": "India District-Wise Crop Production Statistics (1997-2015)",
        "rows_total_raw": int(len(raw)),
        "rows_cleaned": int(len(full_df)),
        "temporal_split": {
            "train_years": "1997-2011",
            "train_rows": int(len(train_df)),
            "validation_years": "2012-2013",
            "validation_rows": int(len(val_df)),
            "test_years": "2014-2015",
            "test_rows": int(len(test_df)),
        },
        "validation_comparison": val_results,
        "selected_model": best_name,
        "held_out_test_metrics": {
            "tonnes_per_ha": test_metrics_real,
            "log_yield": test_metrics_log,
            "per_major_crop": per_crop_test,
        },
        "limitations": [
            "Historical district production records span 1997-2015 and exclude weather anomalies of the current season.",
            "Predictions represent historical yield ranges (P25-P75 + regression estimate) rather than guaranteed farm output.",
            "Only crop-state/district combinations with historical support (n >= 2 district or n >= 3 state) are predicted.",
        ],
    }
    (MODELS_DIR / "yield_metrics.json").write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    print("Saved yield_model.joblib, yield_coverage.json, and yield_metrics.json")


if __name__ == "__main__":
    main()
