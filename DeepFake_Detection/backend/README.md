# DeepGuard AI — Backend API

This is the standalone Python/Flask backend service for DeepGuard AI. It performs MediaPipe facial detection and TensorFlow CNN inference, exposing a REST API with CORS support.

## Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Root API status, active model, and metadata |
| `GET` | `/api/health` | Health check endpoint (used by hosting platforms) |
| `GET` | `/api/info` | Model specifications, threshold, and detector info |
| `POST` | `/api/predict` | Multipart form upload (`image`) returning prediction results |

---

## Deploying to Render (Recommended Free Hosting)

1. Sign up / Log in to [Render](https://render.com).
2. Click **New +** > **Web Service**.
3. Connect your GitHub repository: `2_CS22023_Artificial-Intelligence_GP_Deepfake_Detection`.
4. Configure the settings:
   - **Name**: `deepguard-ai-backend` (or your choice)
   - **Root Directory**: `DeepFake_Detection`
   - **Runtime**: `Docker`
   - **Dockerfile Path**: `backend/Dockerfile`
   - **Docker Context**: `.`
   - **Instance Type**: `Free` (or Starter for dedicated memory)
5. Under **Environment Variables**, add:
   - `PORT`: `10000` (Render's default)
   - `CORS_ORIGINS`: `*` (or your Vercel/Netlify frontend URL)
6. Click **Deploy Web Service**.
7. Once deployed, copy your service URL (e.g., `https://deepguard-ai-backend.onrender.com`).
   - Test it by opening `https://deepguard-ai-backend.onrender.com/api/health` in your browser.

> **Render Free Tier Note:** Free instances go to sleep after 15 minutes of inactivity. When a new request arrives, it may take 30–50 seconds to spin up. The DeepGuard frontend has built-in connection checking and cold-start notifications for this.

---

## Deploying to Railway

1. Sign up at [Railway](https://railway.app).
2. Click **New Project** > **Deploy from GitHub repo**.
3. Select this repository.
4. Go to **Settings**:
   - **Root Directory**: `/DeepFake_Detection`
   - **Dockerfile Path**: `backend/Dockerfile`
5. Railway will automatically build and assign a public domain under **Settings > Networking > Generate Domain**.

---

## Local Development & Testing

From `DeepFake_Detection/`:

```powershell
# Using the workspace virtual environment:
..\.venv\Scripts\python.exe -m backend.app
```

The API will be live at `http://127.0.0.1:5000/`.
