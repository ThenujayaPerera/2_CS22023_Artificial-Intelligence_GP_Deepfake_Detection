# DeepGuard AI — Standalone Frontend

A modern, fast, zero-build static web interface for DeepGuard AI. It communicates with the DeepGuard AI backend REST API via CORS.

---

## Deploying to Vercel (Recommended)

1. Go to [vercel.com](https://vercel.com) and log in.
2. Click **Add New...** > **Project**.
3. Import your GitHub repository: `2_CS22023_Artificial-Intelligence_GP_Deepfake_Detection`.
4. In the project setup screen:
   - **Root Directory**: Click *Edit* and select `DeepFake_Detection/frontend`.
   - **Framework Preset**: *Other* (Leave Build and Output settings empty / default).
5. Click **Deploy**.
6. Once deployed, open your live Vercel URL!
7. Point it to your backend:
   - Either edit `config.js` with your backend URL (e.g. `https://your-backend.onrender.com`), or
   - Click the **Backend Offline / Connected** button in the navbar directly in your live website, enter your backend URL, and click **Save & Connect**!

---

## Deploying to Netlify

### Option A: Drag & Drop (Instant)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the `DeepFake_Detection/frontend` folder from your file explorer.
3. Your site is instantly live!

### Option B: Git Integration
1. Click **Add new site** > **Import an existing project**.
2. Connect your GitHub repository.
3. Set **Base directory** to `DeepFake_Detection/frontend`.
4. Leave build command blank and publish directory as `.`.
5. Click **Deploy DeepGuard**.

---

## Deploying to GitHub Pages

1. In your GitHub repository settings, navigate to **Pages**.
2. If deploying from a branch, select your branch and set the folder (or use a GitHub Actions workflow to publish `DeepFake_Detection/frontend` to the `gh-pages` branch).
3. Update `config.js` with your production backend URL.

---

## Local Development

You can run this frontend locally with any static HTTP server or Python:

```powershell
# From DeepFake_Detection/frontend:
python -m http.server 3000
```

Open `http://localhost:3000` in your browser.
