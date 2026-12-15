/**
 * DeepGuard AI — Standalone Frontend Logic
 * Supports decoupled hosting (Vercel, Netlify, GitHub Pages) and backend APIs (Render, Railway, Local)
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- DOM Elements ---
  const form = document.querySelector("#upload-form");
  const input = document.querySelector("#image-input");
  const dropZone = document.querySelector("#drop-zone");
  const previewArea = document.querySelector("#preview-area");
  const uploadedPreview = document.querySelector("#uploaded-preview");
  const fileName = document.querySelector("#file-name");
  const fileSize = document.querySelector("#file-size");
  const analyzeButton = document.querySelector("#analyze-button");
  const buttonText = document.querySelector("#button-text");
  const buttonIcon = document.querySelector("#button-icon");
  const statusMessage = document.querySelector("#status");
  const result = document.querySelector("#result");

  // Model Metadata
  const activeModel = document.querySelector("#active-model");
  const activeThreshold = document.querySelector("#active-threshold");

  // Status & Modal Elements
  const statusBtn = document.querySelector("#backend-status-btn");
  const statusText = document.querySelector("#backend-status-text");
  const modal = document.querySelector("#backend-modal");
  const closeModalBtn = document.querySelector("#close-modal-btn");
  const backendUrlInput = document.querySelector("#backend-url-input");
  const testBackendBtn = document.querySelector("#test-backend-btn");
  const saveBackendBtn = document.querySelector("#save-backend-btn");
  const testConnectionResult = document.querySelector("#test-connection-result");

  let selectedFile = null;
  let previewURL = null;
  let isAnalyzing = false;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const allowedExtensions = /\.(jpe?g|png|webp)$/i;

  // --- Backend URL Resolution ---
  function getBackendUrl() {
    const saved = localStorage.getItem("deepguard_backend_url");
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, "");
    }
    const configured = window.DEEPGUARD_CONFIG?.DEFAULT_BACKEND_URL;
    if (configured && configured.trim()) {
      return configured.trim().replace(/\/+$/, "");
    }
    // Fallback: If hosted on same server, use current origin; else localhost
    if (window.location.origin && window.location.origin.startsWith("http")) {
      return window.location.origin;
    }
    return "http://127.0.0.1:5000";
  }

  function setBackendUrl(url) {
    const clean = url.trim().replace(/\/+$/, "");
    localStorage.setItem("deepguard_backend_url", clean);
  }

  // --- Backend Connection & Health Check ---
  async function checkBackendHealth() {
    const backendUrl = getBackendUrl();
    statusBtn.className = "status-pill checking";
    statusText.textContent = "Connecting...";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(`${backendUrl}/api/info`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        statusBtn.className = "status-pill online";
        statusText.textContent = "Backend Online";

        if (data.model_name && activeModel) {
          activeModel.textContent = data.model_name;
        }
        if (data.threshold !== undefined && activeThreshold) {
          activeThreshold.textContent = Number(data.threshold).toFixed(2);
        }
        return true;
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (err) {
      statusBtn.className = "status-pill offline";
      const isRender = backendUrl.includes("onrender.com");
      statusText.textContent = isRender ? "Backend Sleeping / Offline" : "Backend Offline";
      return false;
    }
  }

  // --- Format File Size ---
  function formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  // --- Status Notification ---
  function showStatus(message, type = "info") {
    statusMessage.textContent = message;
    if (type === "error") {
      statusMessage.style.color = "var(--fake)";
    } else if (type === "success") {
      statusMessage.style.color = "var(--real)";
    } else {
      statusMessage.style.color = "var(--primary)";
    }
  }

  function resetResult() {
    result.classList.add("hidden");
    const resultCard = document.querySelector("#result-card");
    resultCard.classList.remove("real", "fake");
    document.querySelector("#confidence-bar").style.width = "0%";
  }

  // --- File Selection Handling ---
  function setFile(file) {
    if (isAnalyzing || !file) return;

    if (!allowedTypes.includes(file.type) && !allowedExtensions.test(file.name)) {
      selectedFile = null;
      input.value = "";
      if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
      }
      uploadedPreview.removeAttribute("src");
      previewArea.classList.add("hidden");
      analyzeButton.disabled = true;
      resetResult();
      showStatus("Unsupported format. Please select a JPG, PNG, or WEBP image.", "error");
      return;
    }

    if (previewURL) {
      URL.revokeObjectURL(previewURL);
    }

    selectedFile = file;
    previewURL = URL.createObjectURL(file);

    uploadedPreview.src = previewURL;
    fileName.textContent = file.name;
    fileSize.textContent = `(${formatBytes(file.size)})`;

    previewArea.classList.remove("hidden");
    analyzeButton.disabled = false;

    resetResult();
    showStatus("");
  }

  input.addEventListener("change", () => {
    if (input.files && input.files[0]) {
      setFile(input.files[0]);
    }
  });

  // Drag and drop events
  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      if (!isAnalyzing) {
        dropZone.classList.add("dragging");
      }
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.remove("dragging");
    });
  });

  dropZone.addEventListener("drop", (event) => {
    if (isAnalyzing) return;
    const file = event.dataTransfer?.files[0];
    if (file) setFile(file);
  });

  // --- Display CNN Result ---
  function displayResult(data) {
    const processedImage = document.querySelector("#processed-image");
    const faceInfo = document.querySelector("#face-info");
    const predictionLabel = document.querySelector("#prediction-label");
    const confidence = document.querySelector("#confidence");
    const fakeProbability = document.querySelector("#fake-probability");
    const resultModel = document.querySelector("#result-model");
    const resultFaces = document.querySelector("#result-faces");
    const confidenceBar = document.querySelector("#confidence-bar");
    const resultCard = document.querySelector("#result-card");

    processedImage.src = data.processed_image;
    faceInfo.textContent = `${data.detector} isolated the clearest face region.`;
    predictionLabel.textContent = data.label;

    const confidencePercent = (data.confidence * 100).toFixed(2);
    const fakePercent = (data.fake_probability * 100).toFixed(2);

    confidence.textContent = `${confidencePercent}%`;
    fakeProbability.textContent = `${fakePercent}%`;
    resultModel.textContent = data.model_name;
    if (resultFaces) {
      resultFaces.textContent = `${data.face_count} detected face(s)`;
    }

    resultCard.classList.remove("real", "fake");

    if (data.label === "FAKE") {
      resultCard.classList.add("fake");
      confidenceBar.style.background = "linear-gradient(90deg, #f43f5e, #fb7185)";
    } else {
      resultCard.classList.add("real");
      confidenceBar.style.background = "linear-gradient(90deg, #10b981, #34d399)";
    }

    result.classList.remove("hidden");

    requestAnimationFrame(() => {
      confidenceBar.style.width = `${confidencePercent}%`;
    });

    result.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  // --- Form Submit (Inference Request) ---
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!selectedFile || isAnalyzing) return;

    isAnalyzing = true;
    analyzeButton.disabled = true;
    buttonText.textContent = "Analysing Image...";
    buttonIcon.textContent = "⏳";

    resetResult();
    const backendUrl = getBackendUrl();
    const isRender = backendUrl.includes("onrender.com");
    showStatus(
      isRender
        ? "Processing image... (Note: Free-tier backends may take ~30s on cold start)"
        : "Processing image with neural network..."
    );

    try {
      const body = new FormData();
      body.append("image", selectedFile);

      const response = await fetch(`${backendUrl}/api/predict`, {
        method: "POST",
        body: body,
      });

      const data = await response.json();

      if (!response.ok || !data.evaluated) {
        throw new Error(data.error || "Image analysis failed. Please verify the facial image.");
      }

      displayResult(data);
      showStatus("");
    } catch (error) {
      let msg = error.message || "An unexpected error occurred.";
      if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
        msg = `Could not connect to backend at ${backendUrl}. If using Render free tier, the backend may be spinning up from sleep. Please check your Backend URL in the navbar.`;
      }
      showStatus(msg, "error");
    } finally {
      isAnalyzing = false;
      analyzeButton.disabled = !selectedFile;
      buttonText.textContent = "Analyse Image";
      buttonIcon.textContent = "→";
    }
  });

  // --- Modal Logic ---
  statusBtn.addEventListener("click", () => {
    backendUrlInput.value = getBackendUrl();
    testConnectionResult.textContent = "";
    testConnectionResult.className = "test-result";
    modal.classList.remove("hidden");
  });

  closeModalBtn.addEventListener("click", () => {
    modal.classList.add("hidden");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.add("hidden");
    }
  });

  testBackendBtn.addEventListener("click", async () => {
    const candidateUrl = backendUrlInput.value.trim().replace(/\/+$/, "");
    if (!candidateUrl) {
      testConnectionResult.textContent = "Please enter a valid URL.";
      testConnectionResult.style.color = "var(--fake)";
      return;
    }

    testConnectionResult.textContent = "Testing connection...";
    testConnectionResult.style.color = "var(--warning)";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(`${candidateUrl}/api/info`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const info = await res.json();
        testConnectionResult.textContent = `✓ Connected! Model: ${info.model_name}`;
        testConnectionResult.style.color = "var(--real)";
      } else {
        testConnectionResult.textContent = `✗ Server responded with HTTP ${res.status}`;
        testConnectionResult.style.color = "var(--fake)";
      }
    } catch (err) {
      testConnectionResult.textContent = `✗ Connection failed: ${err.message}`;
      testConnectionResult.style.color = "var(--fake)";
    }
  });

  saveBackendBtn.addEventListener("click", () => {
    const newUrl = backendUrlInput.value.trim();
    if (newUrl) {
      setBackendUrl(newUrl);
    } else {
      localStorage.removeItem("deepguard_backend_url");
    }
    modal.classList.add("hidden");
    checkBackendHealth();
  });

  // Initial backend check on page load
  checkBackendHealth();
});
