"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RecorderState =
  | { status: "idle" }
  | { status: "recording"; startedAt: number }
  | { status: "processing" }
  | { status: "ready"; url: string; recordedAt: Date }
  | { status: "error"; message: string };

const DURATION_MS = 6000;

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number>();
  const [title, setTitle] = useState("Dreamscapes");
  const [subtitle, setSubtitle] = useState("Generative motion study");
  const [recorderState, setRecorderState] = useState<RecorderState>({
    status: "idle"
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let start = performance.now();

    const render = (timestamp: number) => {
      const elapsed = timestamp - start;
      const time = elapsed / 1000;
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#0d1b2a");
      gradient.addColorStop(0.5, "#1b263b");
      gradient.addColorStop(1, "#415a77");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const circles = 24;
      for (let i = 0; i < circles; i++) {
        const ratio = i / circles;
        const radius = 40 + Math.sin(time * 1.1 + ratio * Math.PI * 2) * 28;
        const x =
          width / 2 +
          Math.cos(time * 0.9 + ratio * Math.PI * 4) * (160 + i * 3);
        const y =
          height / 2 +
          Math.sin(time * 1.2 + ratio * Math.PI * 3) * (120 + i * 4);

        ctx.beginPath();
        ctx.fillStyle = `hsla(${(ratio * 220 + time * 30) % 360}, 75%, 62%, ${
          0.85 - ratio * 0.5
        })`;
        ctx.shadowBlur = 24;
        ctx.shadowColor = ctx.fillStyle;
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.font = "800 40px 'Inter', sans-serif";
      ctx.fillText(title, width / 2, height / 2 - 18);
      ctx.font = "400 20px 'Inter', sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.fillText(subtitle, width / 2, height / 2 + 16);

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [title, subtitle]);

  const handleRecord = useCallback(async () => {
    if (!canvasRef.current) return;
    if (recorderState.status === "recording") return;

    const stream = canvasRef.current.captureStream(60);
    const mimeTypes = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];

    const mimeType = mimeTypes.find((type) => MediaRecorder.isTypeSupported(type));

    if (!mimeType) {
      setRecorderState({
        status: "error",
        message: "This browser cannot record WebM videos."
      });
      return;
    }

    const chunks: Blob[] = [];

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 4_000_000
    });

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = (event) => {
      setRecorderState({
        status: "error",
        message: event.error?.message ?? "Recording failed."
      });
    };

    recorder.onstop = () => {
      if (!chunks.length) {
        setRecorderState({
          status: "error",
          message: "No data was captured."
        });
        return;
      }

      setRecorderState({ status: "processing" });
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      setRecorderState({
        status: "ready",
        url,
        recordedAt: new Date()
      });
    };

    recorder.start();
    setRecorderState({ status: "recording", startedAt: Date.now() });

    setTimeout(() => {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    }, DURATION_MS);
  }, [recorderState.status]);

  useEffect(
    () => () => {
      if (recorderState.status === "ready") {
        URL.revokeObjectURL(recorderState.url);
      }
    },
    [recorderState]
  );

  return (
    <main className="page">
      <section className="panel">
        <header>
          <h1>Agentic Video Studio</h1>
          <p>Design a short ambient video and export it instantly.</p>
        </header>

        <div className="inputs">
          <label>
            <span>Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Video title"
            />
          </label>
          <label>
            <span>Subtitle</span>
            <input
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Supporting line"
            />
          </label>
        </div>

        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="canvas"
        />

        <div className="actions">
          <button
            onClick={handleRecord}
            className="primary"
            disabled={recorderState.status === "recording"}
          >
            {recorderState.status === "recording" ? "Recording..." : "Create Video"}
          </button>
          {recorderState.status === "ready" && (
            <a
              href={recorderState.url}
              download={`agentic-video-${recorderState.recordedAt
                .toISOString()
                .replace(/[:.]/g, "-")}.webm`}
              className="secondary"
            >
              Download WebM
            </a>
          )}
        </div>

        <footer className="status">
          {recorderState.status === "idle" && (
            <span className="muted">Ready to capture a 6 second video.</span>
          )}
          {recorderState.status === "recording" && (
            <span className="accent">
              Recording… {(Date.now() - recorderState.startedAt) / 1000 < 2
                ? "warming up"
                : "capturing motion"}
            </span>
          )}
          {recorderState.status === "processing" && (
            <span className="accent">Finalizing video…</span>
          )}
          {recorderState.status === "ready" && (
            <span className="accent">Video ready. Download or adjust settings.</span>
          )}
          {recorderState.status === "error" && (
            <span className="error">{recorderState.message}</span>
          )}
        </footer>
      </section>
    </main>
  );
}
