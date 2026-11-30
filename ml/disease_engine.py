"""
Plant Health & Disease Image Screening Engine for Khetora AI.

Supports:
1) Trained ONNX MobileNetV2 classifier (ml/models/plant_disease_mobilenetv2.onnx)
   via OpenCV DNN when trained weights + class_names exist.
2) Deterministic OpenCV Botanical Visual Screening (always active):
   - Image validity, sharpness (Laplacian variance), brightness/exposure checks
   - Excess-Green (ExG) + HSV foliage segmentation
   - Visual symptom measurements: healthy chlorophyll %, chlorosis/yellowing %,
     necrotic/brown spot lesions %, pale powdery patch %, orange/rust area %
   - Transparently marked as visual screening (prototype) when neither trained
     ONNX CNN weights nor Vision LLM API is active.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import cv2
import numpy as np

MODELS_DIR = Path(__file__).resolve().parent / "models"
ONNX_PATH = MODELS_DIR / "plant_disease_mobilenetv2.onnx"
CLASSES_PATH = MODELS_DIR / "plant_disease_classes.json"
METRICS_PATH = MODELS_DIR / "disease_metrics.json"


class DiseaseEngine:
    def __init__(self) -> None:
        self.onnx_net = None
        self.class_names: list[str] = []
        self.model_metrics: dict[str, Any] | None = None
        if ONNX_PATH.exists() and CLASSES_PATH.exists():
            try:
                self.onnx_net = cv2.dnn.readNetFromONNX(str(ONNX_PATH))
                self.class_names = json.loads(CLASSES_PATH.read_text(encoding="utf-8"))
                if METRICS_PATH.exists():
                    self.model_metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
            except Exception:
                self.onnx_net = None

    def status(self) -> dict[str, Any]:
        return {
            "onnx_model_loaded": self.onnx_net is not None,
            "trained_classes_count": len(self.class_names),
            "opencv_screening_ready": True,
            "metrics": self.model_metrics,
        }

    def analyze_bytes(
        self,
        image_bytes: bytes,
        crop_hint: str = "",
        plant_part: str = "leaves",
    ) -> dict[str, Any]:
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if bgr is None:
            return {"ok": False, "error": "Could not decode uploaded image. Please upload a valid JPG, PNG, or WEBP photo."}

        h, w = bgr.shape[:2]
        if h < 64 or w < 64:
            return {"ok": False, "error": "Image resolution is too small. Please capture a clearer close-up photo."}

        # Resize to balanced analysis resolution while preserving aspect ratio
        max_dim = 512
        scale = min(max_dim / max(h, w), 1.0)
        if scale < 1.0:
            bgr_proc = cv2.resize(bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        else:
            bgr_proc = bgr

        gray = cv2.cvtColor(bgr_proc, cv2.COLOR_BGR2GRAY)
        blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        mean_brightness = float(gray.mean())

        hsv = cv2.cvtColor(bgr_proc, cv2.COLOR_BGR2HSV)
        b_ch, g_ch, r_ch = cv2.split(bgr_proc.astype(np.float32))
        exg = 2.0 * g_ch - r_ch - b_ch

        # Segment plant tissue accurately, anchoring to leaf chlorophyll to avoid background soil false positives
        green_mask = ((exg > 12.0) | ((hsv[:, :, 0] >= 28) & (hsv[:, :, 0] <= 92) & (hsv[:, :, 1] >= 35))) & (hsv[:, :, 2] >= 25)
        yellow_mask = (hsv[:, :, 0] >= 18) & (hsv[:, :, 0] < 32) & (hsv[:, :, 1] >= 50) & (hsv[:, :, 2] >= 65)
        brown_necrosis_mask = (
            (hsv[:, :, 0] >= 3) & (hsv[:, :, 0] <= 22) & (hsv[:, :, 1] >= 35) & (hsv[:, :, 2] >= 25) & (hsv[:, :, 2] < 160)
        )
        # Exclude clipped white specular sun glare (V > 242) so glossy sunlit leaves aren't mistaken for powdery mildew
        powdery_mask = (hsv[:, :, 1] <= 42) & (hsv[:, :, 2] >= 165) & (hsv[:, :, 2] <= 242)
        # Bright orange-ochre rust pustules (distinct from darker brown necrotic blight spots)
        rust_mask = (hsv[:, :, 0] >= 7) & (hsv[:, :, 0] <= 17) & (hsv[:, :, 1] >= 145) & (hsv[:, :, 2] >= 155)
        dark_sooty_mask = (hsv[:, :, 2] < 55) & (hsv[:, :, 1] < 120)

        total_pixels = float(bgr_proc.shape[0] * bgr_proc.shape[1])
        part_norm = (plant_part or "leaves").strip().lower()

        if part_norm in ("fruit", "flower", "stem"):
            saturated_organ = (hsv[:, :, 1] >= 48) & (hsv[:, :, 2] >= 45)
            plant_region = green_mask | saturated_organ | brown_necrosis_mask
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
            leaf_area_mask = cv2.morphologyEx(plant_region.astype(np.uint8), cv2.MORPH_CLOSE, kernel) > 0
        elif float(green_mask.sum()) >= 0.015 * total_pixels:
            # Fill interior holes (spots, powdery/rust lesions inside leaves) without dilating into outside soil
            core_u8 = ((green_mask | yellow_mask).astype(np.uint8)) * 255
            contours, _ = cv2.findContours(core_u8, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            filled_core = np.zeros_like(core_u8)
            min_comp_area = max(32.0, 0.002 * total_pixels)
            for cnt in contours:
                if cv2.contourArea(cnt) >= min_comp_area:
                    cv2.drawContours(filled_core, [cnt], -1, 255, cv2.FILLED)
            small_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
            leaf_area_mask = cv2.morphologyEx((filled_core > 0).astype(np.uint8), cv2.MORPH_CLOSE, small_close) > 0
        else:
            plant_region = green_mask | yellow_mask | brown_necrosis_mask
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
            leaf_area_mask = cv2.morphologyEx(plant_region.astype(np.uint8), cv2.MORPH_CLOSE, kernel) > 0

        leaf_pixels = float(leaf_area_mask.sum())
        foliage_coverage_pct = round(100.0 * leaf_pixels / total_pixels, 1)

        if leaf_pixels > 0:
            if part_norm in ("fruit", "flower"):
                healthy_organ = leaf_area_mask & ~brown_necrosis_mask & ~powdery_mask & ~dark_sooty_mask
                healthy_green_pct = round(100.0 * float(healthy_organ.sum()) / leaf_pixels, 1)
                chlorosis_pct = 0.0
                rust_pct = 0.0
            else:
                healthy_green_pct = round(100.0 * float((green_mask & ~yellow_mask & ~brown_necrosis_mask).sum()) / leaf_pixels, 1)
                chlorosis_pct = round(100.0 * float((yellow_mask & leaf_area_mask).sum()) / leaf_pixels, 1)
                rust_pct = round(100.0 * float((rust_mask & ~brown_necrosis_mask & leaf_area_mask).sum()) / leaf_pixels, 1)

            necrosis_pct = round(100.0 * float((brown_necrosis_mask & leaf_area_mask).sum()) / leaf_pixels, 1)
            powdery_pct = round(100.0 * float((powdery_mask & leaf_area_mask).sum()) / leaf_pixels, 1)
            dark_sooty_pct = round(100.0 * float((dark_sooty_mask & leaf_area_mask).sum()) / leaf_pixels, 1)

            rust_lesion_mask = (rust_mask & ~brown_necrosis_mask) if part_norm not in ("fruit", "flower") else np.zeros_like(brown_necrosis_mask)
            lesion_bin = ((brown_necrosis_mask | (dark_sooty_mask & ~green_mask) | rust_lesion_mask) & leaf_area_mask).astype(np.uint8) * 255
            num_labels, _, stats, _ = cv2.connectedComponentsWithStats(lesion_bin, connectivity=8)
            areas = [int(stats[idx, cv2.CC_STAT_AREA]) for idx in range(1, num_labels)]
            spot_count = int(sum(1 for a in areas if 12 <= a <= 5000))
            tiny_stipple_count = int(sum(1 for a in areas if 4 <= a < 28))
            large_blight_patches = int(sum(1 for a in areas if a > 1200))
        else:
            healthy_green_pct = chlorosis_pct = necrosis_pct = powdery_pct = rust_pct = dark_sooty_pct = 0.0
            spot_count = tiny_stipple_count = large_blight_patches = 0

        quality_issues = []
        if blur_score < 14.0:
            quality_issues.append("low_sharpness")
        if mean_brightness < 35.0:
            quality_issues.append("too_dark")
        elif mean_brightness > 235.0:
            quality_issues.append("overexposed")
        if foliage_coverage_pct < 6.0:
            quality_issues.append("low_plant_visibility")

        cv_metrics = {
            "resolution": f"{w}x{h}",
            "sharpness_laplacian": round(blur_score, 1),
            "mean_brightness": round(mean_brightness, 1),
            "foliage_coverage_pct": foliage_coverage_pct,
            "healthy_green_pct": healthy_green_pct,
            "chlorosis_yellowing_pct": chlorosis_pct,
            "necrosis_browning_pct": necrosis_pct,
            "pale_powdery_pct": powdery_pct,
            "rust_orange_pct": rust_pct,
            "dark_sooty_pct": dark_sooty_pct,
            "detected_lesion_regions": spot_count,
            "tiny_stipple_count": tiny_stipple_count,
            "large_blight_patches": large_blight_patches,
            "quality_issues": quality_issues,
        }

        onnx_prediction = None
        if self.onnx_net is not None and not ("low_plant_visibility" in quality_issues):
            onnx_prediction = self._run_onnx(bgr_proc)

        stress_score = chlorosis_pct * 0.8 + necrosis_pct * 1.2 + powdery_pct * 0.9 + rust_pct * 1.1 + dark_sooty_pct * 0.7
        if "low_plant_visibility" in quality_issues or (blur_score < 8.0 and part_norm not in ("fruit", "flower")):
            pattern_code = "UNCLEAR_PHOTO"
            severity = "uncertain"
            visual_match_score = 0.35
        elif stress_score < 8.5 and healthy_green_pct >= 72.0 and spot_count < 6 and rust_pct < 3.0 and powdery_pct < 6.0 and necrosis_pct < 5.0:
            pattern_code = "APPEARS_HEALTHY"
            severity = "low"
            visual_match_score = round(min(0.84, 0.65 + (healthy_green_pct - 72.0) * 0.006), 2)
        elif powdery_pct >= 8.0 and powdery_pct > necrosis_pct:
            pattern_code = "PALE_POWDERY_SURFACE"
            severity = "moderate" if powdery_pct < 24.0 else "high"
            visual_match_score = round(min(0.82, 0.62 + powdery_pct * 0.006), 2)
        elif rust_pct >= 3.5:
            pattern_code = "RUST_LIKE_DISCOLORATION"
            severity = "moderate" if rust_pct < 16.0 else "high"
            visual_match_score = round(min(0.82, 0.62 + rust_pct * 0.01), 2)
        elif necrosis_pct >= 7.5 or large_blight_patches >= 2 or spot_count >= 10 or dark_sooty_pct >= 14.0:
            pattern_code = "NECROTIC_SPOTS_OR_BLIGHT"
            severity = "moderate" if (necrosis_pct < 28.0 and large_blight_patches < 3) else "high"
            visual_match_score = round(min(0.82, 0.61 + min(necrosis_pct, 30.0) * 0.005 + min(spot_count, 20) * 0.003), 2)
        elif chlorosis_pct >= 14.0:
            pattern_code = "CHLOROSIS_YELLOWING"
            severity = "moderate" if chlorosis_pct < 35.0 else "high"
            visual_match_score = round(min(0.81, 0.60 + chlorosis_pct * 0.005), 2)
        else:
            pattern_code = "MILD_VISUAL_STRESS"
            severity = "low"
            visual_match_score = 0.58

        return {
            "ok": True,
            "crop_hint": crop_hint,
            "plant_part": plant_part or "leaves",
            "cv_metrics": cv_metrics,
            "visual_pattern_code": pattern_code,
            "visual_match_score": visual_match_score,
            "preliminary_severity": severity,
            "onnx_prediction": onnx_prediction,
        }

    def _run_onnx(self, bgr: np.ndarray) -> dict[str, Any] | None:
        if self.onnx_net is None or not self.class_names:
            return None
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        resized = cv2.resize(rgb, (224, 224), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        norm = (resized - mean) / std
        blob = np.transpose(norm, (2, 0, 1))[np.newaxis, ...]
        self.onnx_net.setInput(blob)
        logits = self.onnx_net.forward()[0]
        exp_logits = np.exp(logits - np.max(logits))
        probs = exp_logits / exp_logits.sum()
        top_idx = np.argsort(probs)[::-1][:3]
        top3 = [{"label": self.class_names[int(i)], "confidence": round(float(probs[int(i)]), 4)} for i in top_idx]
        return {
            "top_label": top3[0]["label"],
            "confidence": top3[0]["confidence"],
            "top_3": top3,
            "low_confidence": top3[0]["confidence"] < 0.65,
        }
