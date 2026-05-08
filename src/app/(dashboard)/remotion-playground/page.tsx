"use client";

import React, { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { Loader2, Download, Play, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaygroundComposition } from "../../../../remotion/compositions/PlaygroundComposition";
import type { BaseCompositionProps } from "../../../../remotion/types";

// Load Remotion Player client-side only (no SSR)
const RemotionPlayer = dynamic(
  () => import("@remotion/player").then((m) => ({ default: m.Player })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center w-full h-full bg-muted rounded-xl">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    ),
  }
);

// ─── Default example props ─────────────────────────────────────────────────
const EXAMPLE_PROPS: BaseCompositionProps = {
  scenes: [
    {
      sceneIndex: 0,
      narration: "This is an AI-generated video — built with VideoForge.",
      visualDescription: "Futuristic tech office with glowing screens",
      duration: 5,
      imageUrl: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1080",
      audioUrl: "",
      durationMs: 5000,
      wordTimestamps: [],
    },
    {
      sceneIndex: 1,
      narration: "Powered by Remotion, React, and NVIDIA AI.",
      visualDescription: "Abstract AI neural network visualization",
      duration: 4,
      imageUrl: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=1080",
      audioUrl: "",
      durationMs: 4000,
      wordTimestamps: [],
    },
    {
      sceneIndex: 2,
      narration: "Turn any idea into a viral video in seconds.",
      visualDescription: "Person holding phone watching viral content",
      duration: 4,
      imageUrl: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=1080",
      audioUrl: "",
      durationMs: 4000,
      wordTimestamps: [],
    },
  ],
};

const ASPECT_RATIOS = {
  "9:16": { width: 1080, height: 1920, label: "9:16 Vertical (Shorts/Reels)" },
  "1:1":  { width: 1080, height: 1080, label: "1:1 Square" },
  "16:9": { width: 1920, height: 1080, label: "16:9 Landscape (YouTube)" },
} as const;

type AspectRatioKey = keyof typeof ASPECT_RATIOS;
type Format = "png" | "gif" | "mp4";
type RenderStatus = "idle" | "bundling" | "rendering" | "done" | "error";

// ─── Component ────────────────────────────────────────────────────────────────
export default function RemotionPlaygroundPage() {
  const [jsonText, setJsonText] = useState(JSON.stringify(EXAMPLE_PROPS, null, 2));
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>("9:16");
  const [format, setFormat] = useState<Format>("png");
  const [frame, setFrame] = useState(0);
  const [status, setStatus] = useState<RenderStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState("output");

  // Parse inputProps from textarea
  const { props, parseError } = useMemo(() => {
    try {
      return { props: JSON.parse(jsonText) as BaseCompositionProps, parseError: null };
    } catch (e) {
      return { props: EXAMPLE_PROPS, parseError: (e as Error).message };
    }
  }, [jsonText]);

  // Compute total duration in frames
  const fps = 30;
  const durationInFrames = useMemo(() => {
    const scenes = props?.scenes ?? [];
    const total = scenes.reduce(
      (sum, s) => sum + Math.max(Math.round((s.durationMs / 1000) * fps), 1),
      0
    );
    return Math.max(total, 1);
  }, [props]);

  const { width, height } = ASPECT_RATIOS[aspectRatio];

  // Render handler
  const handleRender = useCallback(async () => {
    if (parseError) {
      toast.error("Fix JSON errors before rendering.");
      return;
    }

    // Revoke previous object URL
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);

    setStatus("bundling");
    setStatusMessage("Bundling Remotion compositions… (first run takes ~20s)");

    try {
      const res = await fetch("/api/render-playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          compositionId: "PlaygroundComposition",
          inputProps: props,
          format,
          frame: format === "png" ? frame : 0,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? "Render failed");
      }

      setStatus("rendering");
      setStatusMessage("Rendering…");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const ext = format === "gif" ? "gif" : format === "png" ? "png" : "mp4";
      setDownloadUrl(url);
      setDownloadName(`remotion-output.${ext}`);
      setStatus("done");
      setStatusMessage(`Done! ${(blob.size / 1024).toFixed(1)} KB`);
      toast.success("Render complete — ready to download.");
    } catch (err) {
      setStatus("error");
      const msg = err instanceof Error ? err.message : String(err);
      setStatusMessage(msg);
      toast.error(msg);
    }
  }, [parseError, props, format, frame, downloadUrl]);

  const isRendering = status === "bundling" || status === "rendering";

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
        <div>
          <h1 className="text-xl font-bold">Remotion Playground</h1>
          <p className="text-sm text-muted-foreground">
            Edit props, preview live, then render to PNG / GIF / MP4.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setJsonText(JSON.stringify(EXAMPLE_PROPS, null, 2))}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Reset example
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left panel: controls ─────────────────────────────────────── */}
        <div className="w-[420px] shrink-0 flex flex-col border-r border-border overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Info banner */}
            <div className="flex gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-xs">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Edit the <strong>inputProps</strong> JSON below. The preview updates live.
                Click <strong>Render</strong> to produce a real file.
              </span>
            </div>

            {/* Aspect ratio */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Aspect Ratio
              </label>
              <div className="flex gap-2">
                {(Object.keys(ASPECT_RATIOS) as AspectRatioKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => setAspectRatio(key)}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                      aspectRatio === key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            {/* JSON editor */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                InputProps (JSON)
              </label>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                spellCheck={false}
                className={`w-full h-80 p-3 rounded-lg font-mono text-xs bg-muted border resize-y outline-none focus:ring-2 focus:ring-primary/50 ${
                  parseError ? "border-red-500" : "border-border"
                }`}
              />
              {parseError && (
                <p className="text-xs text-red-500">JSON error: {parseError}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {durationInFrames} frames · {(durationInFrames / fps).toFixed(1)}s at {fps}fps
              </p>
            </div>

            {/* Format + frame */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Export Format
              </label>
              <div className="flex gap-2">
                {(["png", "gif", "mp4"] as Format[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium border transition-colors uppercase ${
                      format === f
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {format === "png" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Frame (0 – {durationInFrames - 1})
                </label>
                <input
                  type="number"
                  min={0}
                  max={durationInFrames - 1}
                  value={frame}
                  onChange={(e) => setFrame(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-muted text-sm outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            )}

            {/* Render button */}
            <Button
              className="w-full"
              disabled={isRendering || !!parseError}
              onClick={handleRender}
            >
              {isRendering ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {status === "bundling" ? "Bundling…" : "Rendering…"}
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Render {format.toUpperCase()}
                </>
              )}
            </Button>

            {/* Status */}
            {status !== "idle" && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  status === "error"
                    ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                    : status === "done"
                    ? "bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {isRendering && <Loader2 className="inline w-3.5 h-3.5 mr-1.5 animate-spin" />}
                {statusMessage}
              </div>
            )}

            {/* Download */}
            {downloadUrl && (
              <a
                href={downloadUrl}
                download={downloadName}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                Download {downloadName}
              </a>
            )}

            {/* GIF/MP4 note */}
            {(format === "gif" || format === "mp4") && status === "idle" && (
              <p className="text-xs text-muted-foreground">
                ⏱ GIF/MP4 rendering takes 30–120s depending on duration.
              </p>
            )}
          </div>
        </div>

        {/* ── Right panel: live preview ─────────────────────────────────── */}
        <div className="flex-1 flex flex-col items-center justify-center bg-muted/30 overflow-auto p-6 gap-4">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide self-start">
            Live Preview — {ASPECT_RATIOS[aspectRatio].label}
          </p>

          {/* Player */}
          <div
            className="rounded-xl overflow-hidden shadow-xl"
            style={{
              width: aspectRatio === "16:9" ? 640 : aspectRatio === "1:1" ? 400 : 270,
              height: aspectRatio === "16:9" ? 360 : aspectRatio === "1:1" ? 400 : 480,
            }}
          >
            <RemotionPlayer
              component={PlaygroundComposition}
              inputProps={parseError ? EXAMPLE_PROPS : props}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={width}
              compositionHeight={height}
              style={{ width: "100%", height: "100%" }}
              controls
              loop
            />
          </div>

          {/* Rendered output preview */}
          {downloadUrl && format === "png" && (
            <div className="space-y-2 self-start">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Rendered Output (Frame {frame})
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={downloadUrl}
                alt="Rendered frame"
                className="rounded-xl shadow-lg max-h-96 object-contain"
              />
            </div>
          )}

          {downloadUrl && format === "gif" && (
            <div className="space-y-2 self-start">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Rendered GIF
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={downloadUrl}
                alt="Rendered GIF"
                className="rounded-xl shadow-lg max-h-96 object-contain"
              />
            </div>
          )}

          {downloadUrl && format === "mp4" && (
            <div className="space-y-2 self-start">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Rendered MP4
              </p>
              <video
                src={downloadUrl}
                controls
                loop
                className="rounded-xl shadow-lg max-h-96"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
