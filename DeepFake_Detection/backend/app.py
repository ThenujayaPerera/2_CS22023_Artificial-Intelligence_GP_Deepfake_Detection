"""DeepGuard AI — Dedicated Backend REST API.

Provides endpoints for deepfake detection, model status, and health checks.
Supports CORS for decoupled frontend deployments (Vercel, Netlify, GitHub Pages, etc.).
"""

from __future__ import annotations

import base64
import io
import os
import sys
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image, UnidentifiedImageError

# Ensure root and src modules are always resolvable
CURRENT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = CURRENT_DIR.parent
for search_path in (CURRENT_DIR, PROJECT_ROOT):
    if str(search_path) not in sys.path:
        sys.path.insert(0, str(search_path))

from src.inference import DEFAULT_THRESHOLD, load_model, model_path, predict_image
from src.preprocessing import FaceNotDetectedError

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

app = Flask(__name__)

# Configure CORS so any frontend domain (Vercel, Netlify, localhost) can communicate
cors_origins_env = os.getenv("CORS_ORIGINS", "*").strip()
if cors_origins_env == "*" or not cors_origins_env:
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=False)
else:
    allowed_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}}, supports_credentials=True)


def _active_model_path() -> Path:
    return model_path().expanduser().resolve()


def _model_signature(path: Path) -> tuple[int, int]:
    stat = path.stat()
    return stat.st_mtime_ns, stat.st_size


_loaded_model_path: Path | None = None
_loaded_model_signature: tuple[int, int] | None = None
_loaded_model = None


def get_model():
    """Load the configured model once and reload if the file changes."""
    global _loaded_model, _loaded_model_path, _loaded_model_signature
    path = _active_model_path()
    if not path.is_file():
        raise FileNotFoundError(
            f"Model file not found: {path}. Set MODEL_PATH to a valid .keras model file."
        )
    signature = _model_signature(path)
    if (
        _loaded_model is None
        or path != _loaded_model_path
        or signature != _loaded_model_signature
    ):
        _loaded_model = load_model(path)
        _loaded_model_path = path
        _loaded_model_signature = signature
    return _loaded_model


def _image_data_url(image: Image.Image) -> str:
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=92)
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded}"


@app.get("/")
def root():
    """API welcome and metadata route."""
    try:
        model_name = _active_model_path().name
    except Exception:
        model_name = "unknown"

    return jsonify(
        name="DeepGuard AI Backend API",
        status="online",
        version="1.0.0",
        active_model=model_name,
        threshold=DEFAULT_THRESHOLD,
        endpoints={
            "health": "/api/health",
            "info": "/api/info",
            "predict": "/api/predict [POST (multipart form with 'image')]",
        },
    )


@app.get("/api/health")
@app.get("/api/info")
def health_and_info():
    """Health check and backend capability metadata."""
    try:
        path = _active_model_path()
        model_present = path.is_file()
        model_name = path.name
    except Exception:
        model_present = False
        model_name = "unavailable"

    return jsonify(
        status="healthy" if model_present else "degraded",
        model_name=model_name,
        threshold=DEFAULT_THRESHOLD,
        detector="MediaPipe Face Detection",
        version="1.0.0",
        allowed_extensions=sorted(list(ALLOWED_EXTENSIONS)),
    )


@app.post("/api/predict")
def predict():
    """Run CNN inference on the uploaded face image."""
    uploaded = request.files.get("image")
    if uploaded is None or not uploaded.filename:
        return jsonify(error="Please choose an image to evaluate.", evaluated=False), 400

    extension = Path(uploaded.filename).suffix.lower().lstrip(".")
    if extension not in ALLOWED_EXTENSIONS:
        return (
            jsonify(
                error="Supported image types are JPG, JPEG, PNG, and WEBP.",
                evaluated=False,
            ),
            400,
        )

    try:
        image = Image.open(uploaded.stream).convert("RGB")
        prediction = predict_image(get_model(), image, DEFAULT_THRESHOLD)
    except FaceNotDetectedError as error:
        return jsonify(error=str(error), evaluated=False), 422
    except (OSError, UnidentifiedImageError) as error:
        return jsonify(error=f"Could not read the image: {error}", evaluated=False), 400
    except (FileNotFoundError, ValueError) as error:
        return jsonify(error=str(error), evaluated=False), 500

    return jsonify(
        evaluated=True,
        label=prediction.label,
        confidence=prediction.confidence,
        fake_probability=prediction.fake_probability,
        face_count=prediction.prepared.face_count,
        detector=prediction.prepared.detector_name,
        model_name=_active_model_path().name,
        processed_image=_image_data_url(prediction.prepared.prepared_image),
    )


if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "5000"))
    app.run(host=host, port=port, debug=False)
