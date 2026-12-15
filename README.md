# DeepGuard AI — Deepfake Face Detection

**DeepGuard AI** is a student-developed deepfake detection web application that analyses uploaded facial images using a trained convolutional neural network (CNN). It combines a Flask backend, face preprocessing with MediaPipe, and a responsive HTML/CSS/JavaScript interface.

> **Important:** Predictions are model-generated assessments, not definitive proof that an image is authentic or manipulated.

## Website features

- Home, About, How It Works, and Detection sections
- Image upload through file selection or drag and drop (JPG, JPEG, PNG, WEBP)
- Face detection and preprocessing before classification
- REAL/FAKE prediction, confidence, fake probability, and processed-face preview
- Responsive dark-themed interface

## Technology stack

| Component | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Web backend | Python, Flask |
| Classification | TensorFlow / Keras CNN |
| Face preprocessing | MediaPipe, OpenCV, Pillow |
| Containerization | Docker / Docker Compose |

## Repository structure

```text
.
├── README.md                        # Repository overview (this file)
├── Documents/                       # Project documentation
└── DeepFake_Detection/
    ├── README.md                    # Detailed technical documentation
    ├── docker-compose.yml           # Runs backend (5000) and frontend (3000)
    ├── backend/                     # Dedicated REST API backend
    │   ├── app.py                   # Flask API with CORS and health checks
    │   ├── requirements.txt         # Backend Python dependencies
    │   ├── Dockerfile               # Production Dockerfile for Render/Railway/VPS
    │   ├── render.yaml              # Render blueprint deployment config
    │   └── README.md                # Backend deployment guide
    ├── frontend/                    # Standalone static web frontend
    │   ├── index.html               # Modern UI (zero-build, responsive)
    │   ├── style.css                # Glassmorphic dark styling
    │   ├── script.js                # Dynamic backend connection and inference UI
    │   ├── config.js                # Backend API URL configuration
    │   ├── vercel.json              # Vercel deployment config
    │   ├── netlify.toml             # Netlify deployment config
    │   └── README.md                # Frontend deployment guide (Vercel, Netlify, Pages)
    ├── src/                         # Inference and preprocessing code, selected model
    ├── web/                         # Legacy monolithic Flask interface
    └── model-wise/                  # Model experiments and comparisons
```

## Running locally

### Option 1: Docker Compose (Backend + Frontend)
From `DeepFake_Detection/`:
```powershell
docker compose up --build
```
- Frontend: **http://127.0.0.1:3000/**
- Backend API: **http://127.0.0.1:5000/**

### Option 2: Run Separately with Python
In terminal 1 (Backend API):
```powershell
cd DeepFake_Detection
..\.venv\Scripts\python.exe -m backend.app
```
In terminal 2 (Frontend):
```powershell
cd DeepFake_Detection\frontend
python -m http.server 3000
```
Open **http://127.0.0.1:3000/**.

## Hosting Separately (Cloud Deployment)

- **Backend**: Deploy `DeepFake_Detection` to **Render** or **Railway** using `backend/Dockerfile`. See [Backend Deployment Guide](DeepFake_Detection/backend/README.md).
- **Frontend**: Deploy `DeepFake_Detection/frontend` to **Vercel**, **Netlify**, or **GitHub Pages**. See [Frontend Deployment Guide](DeepFake_Detection/frontend/README.md).
- Connect them: Simply point your frontend to the deployed backend URL using `config.js` or via the interactive "Backend Settings" button directly in the live navbar.

## How detection works

1. The user uploads a supported facial image.
2. The backend prepares a detected face using MediaPipe-based preprocessing. If no face is detected, the application returns an error rather than evaluating the image.
3. The selected E8 CNN model evaluates the prepared face.
4. The website displays the model's predicted class, confidence, fake probability, and processed input.

The application uses the model's sigmoid output as the **REAL** class probability (`REAL = 1`, `FAKE = 0`), and calculates fake probability as `1 - model output`. The configured decision threshold is displayed in the interface.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/` | Serves the website |
| POST | `/api/predict` | Accepts a multipart form image under the key `image` and returns the model assessment |

## Model experiments and documentation

The repository contains the research workflow and E1–E10 model comparison. See [the technical README](DeepFake_Detection/README.md) and [the model index](DeepFake_Detection/model-wise/MODEL_INDEX.md) for notebook order, experiment mapping, and recorded results. The selected application model is E8, a deeper 128×128 CNN with Batch Normalization.

## Deployment status

The application currently has a working local Docker configuration. **A public production URL has not yet been added to this README.** Before publishing, verify live image predictions, deployment resource limits, upload limits, and the public deployment configuration. Do not use GitHub Pages alone to host this Flask/TensorFlow application; it requires a Python application runtime.

## Academic context

Developed for the Essentials of Artificial Intelligence group project at General Sir John Kotelawala Defence University (KDU).
