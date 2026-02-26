"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import styles from "./page.module.css";

type AppState = "idle" | "camera" | "captured" | "analyzing" | "answered";

interface AnalysisResult {
  question: string;
  answer: string;
  explanation: string;
  confidence: "high" | "medium" | "low";
}

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [state, setState] = useState<AppState>("idle");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setState("camera");
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera permission denied. Please allow camera access and try again."
          : "Could not access camera. Make sure no other app is using it.";
      setError(msg);
    }
  }, [facingMode, stopCamera]);

  // Restart camera when facing mode changes while in camera state
  useEffect(() => {
    if (state === "camera") {
      startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCapturedImage(dataUrl);
    stopCamera();
    setState("captured");
  }, [stopCamera]);

  const analyzeImage = useCallback(async () => {
    if (!capturedImage) return;
    setState("analyzing");
    setError(null);
    setResult(null);

    try {
      const base64 = capturedImage.split(",")[1];
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Server error ${res.status}`);
      }

      const data: AnalysisResult = await res.json();
      setResult(data);
      setState("answered");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
      setState("captured");
    }
  }, [capturedImage]);

  const reset = useCallback(() => {
    stopCamera();
    setCapturedImage(null);
    setResult(null);
    setError(null);
    setState("idle");
  }, [stopCamera]);

  const retake = useCallback(() => {
    setCapturedImage(null);
    setResult(null);
    setError(null);
    startCamera();
  }, [startCamera]);

  const confidenceColor = {
    high: "#22c55e",
    medium: "#f59e0b",
    low: "#ef4444",
  };

  return (
    <main className={styles.main}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>&#9654;</span>
          <span>BoardSolve</span>
        </div>
        <p className={styles.tagline}>Point. Snap. Solve.</p>
      </header>

      <div className={styles.container}>
        {/* ── IDLE ── */}
        {state === "idle" && (
          <div className={styles.hero}>
            <div className={styles.heroIcon}>&#128247;</div>
            <h1 className={styles.heroTitle}>Snap Any Board Question</h1>
            <p className={styles.heroDesc}>
              Point your camera at a whiteboard, textbook, or exam question and
              get a detailed answer powered by Claude AI.
            </p>
            <div className={styles.featureList}>
              <div className={styles.feature}>
                <span>&#128064;</span>
                <span>Multiple choice & open-ended</span>
              </div>
              <div className={styles.feature}>
                <span>&#129504;</span>
                <span>Step-by-step explanations</span>
              </div>
              <div className={styles.feature}>
                <span>&#9889;</span>
                <span>Instant answers</span>
              </div>
            </div>
            <button className={styles.btnPrimary} onClick={startCamera}>
              Open Camera
            </button>
            {error && <p className={styles.errorMsg}>{error}</p>}
          </div>
        )}

        {/* ── CAMERA ── */}
        {state === "camera" && (
          <div className={styles.cameraSection}>
            <div className={styles.viewfinder}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={styles.video}
              />
              <div className={styles.overlay}>
                <div className={styles.cornerTL} />
                <div className={styles.cornerTR} />
                <div className={styles.cornerBL} />
                <div className={styles.cornerBR} />
                <p className={styles.hint}>Center the question within the frame</p>
              </div>
            </div>
            <div className={styles.cameraControls}>
              <button className={styles.btnSecondary} onClick={reset}>
                Cancel
              </button>
              <button className={styles.captureBtn} onClick={capturePhoto} aria-label="Capture photo">
                <span className={styles.captureInner} />
              </button>
              <button
                className={styles.btnSecondary}
                onClick={() => setFacingMode((f) => (f === "environment" ? "user" : "environment"))}
                title="Flip camera"
              >
                &#8646;
              </button>
            </div>
          </div>
        )}

        {/* ── CAPTURED ── */}
        {state === "captured" && capturedImage && (
          <div className={styles.capturedSection}>
            <div className={styles.previewWrap}>
              <img src={capturedImage} alt="Captured question" className={styles.preview} />
            </div>
            {error && <p className={styles.errorMsg}>{error}</p>}
            <div className={styles.capturedControls}>
              <button className={styles.btnSecondary} onClick={retake}>
                Retake
              </button>
              <button className={styles.btnPrimary} onClick={analyzeImage}>
                Analyze Question
              </button>
            </div>
          </div>
        )}

        {/* ── ANALYZING ── */}
        {state === "analyzing" && (
          <div className={styles.analyzingSection}>
            <div className={styles.previewWrap}>
              {capturedImage && (
                <img src={capturedImage} alt="Captured question" className={styles.preview} />
              )}
            </div>
            <div className={styles.analyzingStatus}>
              <div className={styles.spinner} />
              <p>Reading the question&hellip;</p>
              <p className={styles.textMuted}>Claude is analyzing your image</p>
            </div>
          </div>
        )}

        {/* ── ANSWERED ── */}
        {state === "answered" && result && (
          <div className={styles.answeredSection}>
            <div className={styles.questionCard}>
              <div className={styles.cardLabel}>Detected Question</div>
              <p className={styles.questionText}>{result.question}</p>
            </div>

            <div className={styles.answerCard}>
              <div className={styles.answerHeader}>
                <div className={styles.cardLabel}>Best Answer</div>
                <span
                  className={styles.confidenceBadge}
                  style={{ color: confidenceColor[result.confidence] }}
                >
                  {result.confidence.charAt(0).toUpperCase() + result.confidence.slice(1)} confidence
                </span>
              </div>
              <p className={styles.answerText}>{result.answer}</p>
            </div>

            <div className={styles.explanationCard}>
              <div className={styles.cardLabel}>Explanation</div>
              <p className={styles.explanationText}>{result.explanation}</p>
            </div>

            <div className={styles.answeredControls}>
              <button className={styles.btnSecondary} onClick={retake}>
                New Question
              </button>
              <button className={styles.btnPrimary} onClick={reset}>
                Start Over
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden canvas for capture */}
      <canvas ref={canvasRef} style={{ display: "none" }} />
    </main>
  );
}
