# Object Classifier

An image-classification web app powered by **TensorFlow MobileNetV2 (ImageNet pretrained weights)**. Upload a photo to receive ranked class predictions and confidence scores through a FastAPI backend and a responsive custom frontend.

**Live demo:** https://object-classifier-voxq.onrender.com/

## Features

- Responsive, custom HTML/CSS/JavaScript interface (no Streamlit)
- Drag-and-drop or browse to upload JPG, PNG, and WebP images (up to 10 MB)
- Select between 1 and 5 predictions
- Ranked predictions with confidence scores
- FastAPI JSON API with health-check endpoint
- MobileNetV2 inference using TensorFlow

> This performs whole-image classification. It does not detect object locations or draw bounding boxes. Confidence scores are model outputs, not guarantees of correctness.

## Architecture

```
Browser (HTML / CSS / JavaScript)
        |
        | multipart/form-data: image + top_k
        v
FastAPI  POST /api/predict
        |
        v
Pillow -> 224x224 RGB -> MobileNetV2 preprocessing
        |
        v
TensorFlow MobileNetV2 -> ImageNet top-k predictions
        |
        v
JSON response -> rendered results in browser
```

## API

### `GET /`
Serves the frontend.

### `GET /api/health`
Returns API status and model information.

### `POST /api/predict`
Accepts multipart form data:

| Field | Type | Details |
|---|---|---|
| `file` | file | JPG, PNG, or WebP image, max 10 MB |
| `top_k` | integer | Number of results, from 1 to 5 (default 5) |

Example response:

```json
{
  "filename": "photo.jpg",
  "model": "MobileNetV2",
  "predictions": [
    {"class_id": "n02084071", "label": "Dog", "confidence": 0.91}
  ]
}
```

Interactive API documentation is available at `/docs`.

## Run locally

Python 3.11 is recommended.

```bash
git clone https://github.com/intekhabstatic/object-classifier.git
cd object-classifier
python -m venv .venv
```

Activate the environment, then install dependencies and start the API:

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app:app --reload
```

```bash
# macOS / Linux
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app:app --reload
```

Open http://127.0.0.1:8000. The first prediction may take longer while TensorFlow initializes and downloads pretrained weights.

## Deploy on Render

The included `render.yaml` configures a Python web service that installs `requirements.txt` and starts FastAPI with Uvicorn. Connect this repository to Render or trigger a deploy for the existing service. The frontend and API are served from the same origin, so no separate frontend API URL or CORS configuration is needed.

Free instances may sleep when idle and have limited memory; the first request after inactivity can be slower.

## Notebook

The `mobilenetv2_image_classifier.ipynb` notebook and `requirements-notebook.txt` remain available for experimentation.

## Credits

Uses TensorFlow's pretrained MobileNetV2 model and ImageNet class labels. The model and its training data are the work of their original creators and contributors.

---

Created by **Intekhab Alam** · [GitHub](https://github.com/intekhabstatic)
