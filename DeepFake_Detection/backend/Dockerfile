# DeepGuard AI - Backend Container Image
# Compatible with Render, Railway, Fly.io, Hugging Face, or VPS

FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MODEL_PATH=/models/model.keras \
    PORT=5000 \
    CORS_ORIGINS="*"

WORKDIR /app

# Install native system libraries required by OpenCV and MediaPipe
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       libglib2.0-0 \
       libgl1 \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --upgrade pip

# Copy and install backend Python dependencies
COPY backend/requirements.txt ./
RUN pip install -r requirements.txt

# Copy backend application and ML source code
COPY src ./src
COPY backend ./backend

# Copy the trained CNN model into the configured model location
COPY src/mediapipe_e08_best.keras /models/model.keras

EXPOSE 5000

# Start Gunicorn server (binds to $PORT provided by hosting platform e.g. Render, Railway)
CMD ["sh", "-c", "exec gunicorn --bind 0.0.0.0:${PORT:-5000} --workers 1 --threads 2 --timeout 180 backend.app:app"]
