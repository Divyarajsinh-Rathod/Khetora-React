"""
Khetora AI — Python ML Microservice (Starlette + Uvicorn)
Exposes Disease Screening/ONNX CV, Smart Irrigation ML, Yield Prediction ML,
and Grounded Agricultural RAG Retrieval on http://127.0.0.1:8001
"""

from __future__ import annotations

import os
from starlette.applications import Starlette
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from disease_engine import DiseaseEngine
from irrigation_engine import IrrigationEngine
from rag_engine import RagEngine
from yield_engine import YieldEngine

disease_engine = DiseaseEngine()
irrigation_engine = IrrigationEngine()
yield_engine = YieldEngine()
rag_engine = RagEngine()


async def health(_request: Request) -> JSONResponse:
    return JSONResponse({
        "status": "ok",
        "service": "Khetora ML Engine",
        "disease": disease_engine.status(),
        "irrigation": irrigation_engine.status(),
        "yield": yield_engine.status(),
        "rag_documents": len(rag_engine.docs),
    })


async def analyze_disease(request: Request) -> JSONResponse:
    content_type = request.headers.get("content-type", "")
    crop_hint = ""
    plant_part = "leaves"
    image_bytes = b""
    if "multipart/form-data" in content_type:
        form = await request.form()
        crop_hint = str(form.get("crop_hint") or "")
        plant_part = str(form.get("plant_part") or "leaves")
        upload = form.get("image")
        if upload is None:
            return JSONResponse({"ok": False, "error": "Image file is required."}, status_code=400)
        image_bytes = await upload.read()
    else:
        body = await request.json()
        crop_hint = str(body.get("crop_hint") or "")
        plant_part = str(body.get("plant_part") or "leaves")
        import base64
        b64 = str(body.get("image_base64") or "")
        if "," in b64:
            b64 = b64.split(",", 1)[1]
        if not b64:
            return JSONResponse({"ok": False, "error": "Image payload is required."}, status_code=400)
        image_bytes = base64.b64decode(b64)

    if len(image_bytes) > 8 * 1024 * 1024:
        return JSONResponse({"ok": False, "error": "Image must be 8 MB or smaller."}, status_code=400)

    result = disease_engine.analyze_bytes(image_bytes, crop_hint=crop_hint, plant_part=plant_part)
    status = 200 if result.get("ok") else 400
    return JSONResponse(result, status_code=status)


async def predict_irrigation(request: Request) -> JSONResponse:
    payload = await request.json()
    result = irrigation_engine.predict(payload)
    return JSONResponse(result, status_code=200 if result.get("ok") else 400)


async def yield_options(_request: Request) -> JSONResponse:
    return JSONResponse(yield_engine.get_options())


async def predict_yield(request: Request) -> JSONResponse:
    payload = await request.json()
    result = yield_engine.predict(payload)
    return JSONResponse(result, status_code=200 if result.get("ok") else 400)


async def retrieve_rag(request: Request) -> JSONResponse:
    payload = await request.json()
    query = str(payload.get("query") or "")
    top_k = min(max(int(payload.get("top_k") or 4), 1), 8)
    docs = rag_engine.retrieve(query, top_k=top_k)
    return JSONResponse({"ok": True, "documents": docs})


async def reload_rag(_request: Request) -> JSONResponse:
    rag_engine.reload()
    return JSONResponse({"ok": True, "rag_documents": len(rag_engine.docs)})


app = Starlette(
    routes=[
        Route("/health", health, methods=["GET"]),
        Route("/predict/disease", analyze_disease, methods=["POST"]),
        Route("/predict/irrigation", predict_irrigation, methods=["POST"]),
        Route("/yield/options", yield_options, methods=["GET"]),
        Route("/predict/yield", predict_yield, methods=["POST"]),
        Route("/rag/retrieve", retrieve_rag, methods=["POST"]),
        Route("/rag/reload", reload_rag, methods=["POST"]),
    ]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("ML_PORT", "8001"))
    uvicorn.run(app, host="127.0.0.1", port=port)
