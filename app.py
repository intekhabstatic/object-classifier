import io
import logging
import os
from functools import lru_cache
from pathlib import Path

import numpy as np
import tensorflow as tf
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(title="Object Classifier API", version="1.0.0")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@lru_cache(maxsize=1)
def load_model():
    logger.info("Loading pretrained MobileNetV2 weights")
    return tf.keras.applications.MobileNetV2(
        weights="imagenet", include_top=True, input_shape=(224, 224, 3)
    )


def classify_image(image: Image.Image, top_k: int):
    resized = image.convert("RGB").resize((224, 224))
    batch = np.expand_dims(np.asarray(resized, dtype=np.float32), axis=0)
    batch = tf.keras.applications.mobilenet_v2.preprocess_input(batch)
    predictions = load_model().predict(batch, verbose=0)
    decoded = tf.keras.applications.mobilenet_v2.decode_predictions(
        predictions, top=top_k
    )[0]
    return [
        {
            "class_id": class_id,
            "label": label.replace("_", " ").title(),
            "confidence": float(score),
        }
        for class_id, label, score in decoded
    ]


@app.get("/", include_in_schema=False)
async def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
async def health():
    return {"status": "ok", "model": "MobileNetV2", "ready": True}


@app.post("/api/predict")
async def predict(
    file: UploadFile = File(...),
    top_k: int = Form(5, ge=1, le=5),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415, detail="Upload a JPG, PNG, or WebP image."
        )

    contents = await file.read(MAX_FILE_SIZE + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Image must be 10 MB or smaller.")

    try:
        image = Image.open(io.BytesIO(contents))
        image.verify()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="This image file could not be opened.")

    try:
        results = classify_image(image, top_k)
    except Exception:
        logger.exception("Prediction failed")
        raise HTTPException(status_code=500, detail="The classifier could not process this image.")

    return {
        "filename": file.filename,
        "model": "MobileNetV2",
        "predictions": results,
    }
