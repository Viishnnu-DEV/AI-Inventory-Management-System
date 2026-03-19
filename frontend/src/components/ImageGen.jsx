import { useState } from "react";
import "../styles/ImageGen.css";

import { useToast } from "../context/ToastContext";

function ImageGen({ setPage }) {
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API_KEY = import.meta.env.VITE_PICSART_API_KEY;

  const generateImage = async () => {
    if (!prompt.trim()) {
      showToast({ type: "warning", message: "Please enter a prompt" });
      return;
    }

    setLoading(true);
    setError("");
    setImageUrl("");

    try {
      // STEP 1: CREATE JOB
      const createRes = await fetch(
        "https://genai-api.picsart.io/v1/text2image",
        {
          method: "POST",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
            "X-Picsart-API-Key": API_KEY,
          },
          body: JSON.stringify({
            prompt,
            width: 1024,
            height: 1024,
            count: 1,
          }),
        }
      );

      const createData = await createRes.json();

      if (!createData.inference_id) {
        throw new Error("Failed to start generation");
      }

      // STEP 2: POLL RESULT
      const image = await pollImage(createData.inference_id);
      setImageUrl(image);
      showToast({ type: "success", title: "Image Generated", message: "Your AI design is ready!" });
    } catch (err) {
      console.error(err);
      const msg = err.message || "Image generation failed";
      setError(msg);
      showToast({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  const pollImage = async (id) => {
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 4000));

      const res = await fetch(
        `https://genai-api.picsart.io/v1/text2image/inferences/${id}`,
        {
          headers: {
            accept: "application/json",
            "X-Picsart-API-Key": API_KEY,
          },
        }
      );

      const data = await res.json();

      if (data.status === "success" && data.data?.length) {
        return data.data[0].url;
      }

      if (data.status === "failed") {
        throw new Error("Generation failed");
      }
    }

    throw new Error("Image generation timed out");
  };

  const saveImage = async () => {
    try {
      setLoading(true);
      const user = localStorage.getItem("userEmail"); // Assuming we store email on login

      const API = import.meta.env.VITE_API_URL;
      const res = await fetch(`${API}/designs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: user || "guest", // Fallback for now
          imageUrl,
          prompt,
          createdAt: new Date(),
        }),
      });

      if (res.ok) {
        showToast({ type: "success", message: "Design saved to gallery!" });
      } else {
        showToast({ type: "error", message: "Failed to save design" });
      }
    } catch (err) {
      console.error("Save error:", err);
      showToast({ type: "error", message: "Failed to save design" });
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = async () => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ai-design-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showToast({ type: "success", message: "Download started" });
    } catch (err) {
      console.error("Download failed:", err);
      showToast({ type: "error", message: "Failed to download image. Try right-clicking to save." });
    }
  };

  return (
    <div className="imagegen-container">
      <div className="imagegen-card">
        <h1>AI Dress Design Generator</h1>


        <textarea
          className="imagegen-textarea"
          placeholder="Describe your dress idea in detail..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows="4"
        />



        <div className="ig-btn-wrapper">
          <button
            className="ig-btn"
            onClick={generateImage}
            disabled={loading}
          >
            {loading ? (
              <div className="ig-loading-container">
                <div className="ig-star">✨</div>
                <span className="ig-loading-text">Generating...</span>
                <div className="ig-star" style={{ animationDelay: "1s" }}>✨</div>
              </div>
            ) : (
              <span className="ig-txt-wrapper">
                {/* Optional SVG Icon */}
                <svg className="ig-btn-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z" fill="currentColor" />
                  <path d="M12 6C8.69 6 6 8.69 6 12C6 15.31 8.69 18 12 18C15.31 18 18 15.31 18 12C18 8.69 15.31 6 12 6ZM12 16C9.79 16 8 14.21 8 12C8 9.79 9.79 8 12 8C14.21 8 16 9.79 16 12C16 14.21 14.21 16 12 16Z" fill="currentColor" />
                </svg>
                <span className="ig-txt-1">
                  {"Generate".split("").map((char, index) => (
                    <span key={index} className="ig-btn-letter">
                      {char}
                    </span>
                  ))}
                </span>
                <span className="ig-txt-2">
                  Creating Magic...
                </span>
              </span>
            )}
          </button>
        </div>

        <button
          className="imagegen-btn back"
          onClick={() => setPage("home")}
        >
          Back
        </button>

        {error && <p className="imagegen-error">{error}</p>}

        {imageUrl && (
          <div className="image-preview">
            <img src={imageUrl} alt="Generated" />
            <div className="action-buttons">
              <button className="download-btn" onClick={downloadImage}>
                Download
              </button>
              <button
                className="save-btn"
                onClick={saveImage}
                disabled={loading}
              >
                Save to Gallery
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ImageGen;
