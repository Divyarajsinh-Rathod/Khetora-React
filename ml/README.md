# Khetora AI — Machine Learning Service (`ml/`)

This directory contains Khetora's reproducible Python ML training pipelines, evaluated model artifacts, and Starlette/Uvicorn inference microservice (`http://127.0.0.1:8001`).

## Included Datasets & Models

1. **Crop Yield Prediction (`train_yield_model.py` -> `yield_engine.py`)**
   - Dataset: `ml/data/crop_production.csv` (246,091 Government of India district-wise crop records, 1997–2015; 226,709 cleaned records).
   - Strict temporal split (zero data leakage): Train `1997–2011`, Validation `2012–2013`, Held-out Test `2014–2015`.
   - Models compared: `RidgeRegression`, `RandomForestRegressor`, `HistGradientBoostingRegressor`.
   - Outputs saved to `ml/models/yield_model.joblib`, `yield_coverage.json`, and `yield_metrics.json`.

2. **Smart Irrigation Advisor (`train_irrigation_model.py` -> `irrigation_engine.py`)**
   - Empirical sensor benchmarks: GCEK Odisha India Paddy & Groundnut dataset (`ml/data/gcek_irrigation.xlsx`) and Cotton irrigation dataset (`ml/data/irrigation_data.csv`).
   - Sensorless Weather + Satellite + FAO-56 Advisor: `GradientBoostingClassifier` trained on FAO-56 Penman-Monteith water-balance reference scenarios (`irrigation_advisor_model.joblib`, `irrigation_metrics.json`). Clearly distinguished from physical field sensors.

3. **Plant & Disease Image Screening (`disease_engine.py` + `train_disease_mobilenetv2.py`)**
   - Always active: OpenCV (`cv2`) image quality validation, Excess-Green leaf segmentation, and quantitative chlorosis/necrosis/powdery/rust symptom ratios.
   - Reproducible MobileNetV2 transfer-learning + ONNX export (`train_disease_mobilenetv2.py`): train on PlantVillage or custom `ImageFolder` datasets using PyTorch (`pip install torch torchvision onnx`) to export `ml/models/plant_disease_mobilenetv2.onnx`, which `disease_engine.py` automatically loads via `cv2.dnn.readNetFromONNX`.
   - When `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured in `server/.env`, Express enhances screening with multimodal vision diagnosis across agricultural crops, vegetables, fruits, flowers, and pests.

4. **Grounded Agricultural RAG (`rag_engine.py`)**
   - Word + character n-gram TF-IDF retrieval over verified ICAR, SAU, KVK, and Government of India scheme documents (`server/data/knowledge_corpus.json`).

## Running the ML Service on macOS

If using Python 3.14 (`/usr/local/bin/python3`) where packages are already installed:
```bash
cd ml
/usr/local/bin/python3 app.py
```

Or inside a dedicated virtual environment:
```bash
cd ml
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```
