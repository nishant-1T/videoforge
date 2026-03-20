import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { BaseCompositionProps } from "../types";

// ─── Constants ───────────────────────────────────────────────────────────────
const GRADIENT_PRESETS = [
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
];
const QUOTE_FONT_SIZE     = 56;
const AUTHOR_FONT_SIZE    = 32;
const QUOTE_MARK_SIZE     = 120;

function QuoteScene({
  text,
  gradient,
  durationFrames,
}: {
  text: string;
  gradient: string;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const textOpacity = spring({ frame, fps, config: { damping: 20 }, durationInFrames: 20 });
  const textY       = interpolate(frame, [0, 20], [40, 0]);
  const lineScale   = interpolate(frame, [15, 35], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: gradient,
        justifyContent: "center",
        alignItems: "center",
        padding: 60,
        flexDirection: "column",
      }}
    >
      {/* Opening quote mark */}
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 60,
          fontSize: QUOTE_MARK_SIZE,
          color: "rgba(255,255,255,0.2)",
          fontFamily: "Georgia, serif",
          lineHeight: 1,
        }}
      >
        "
      </div>

      {/* Quote text */}
      <div
        style={{
          color: "#FFF",
          fontSize: QUOTE_FONT_SIZE,
          fontWeight: 700,
          fontFamily: "Inter, sans-serif",
          textAlign: "center",
          lineHeight: 1.4,
          opacity: textOpacity,
          transform: `translateY(${textY}px)`,
          textShadow: "0 2px 8px rgba(0,0,0,0.3)",
          maxWidth: "85%",
        }}
      >
        {text}
      </div>

      {/* Decorative line */}
      <div
        style={{
          marginTop: 32,
          height: 3,
          width: `${lineScale * 80}px`,
          backgroundColor: "rgba(255,255,255,0.6)",
          borderRadius: 2,
        }}
      />
    </AbsoluteFill>
  );
}

export function QuoteVideo({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  const sequenceItems = scenes.map((scene, idx) => {
    const durationFrames = Math.round((scene.durationMs / 1000) * fps);
    const start = offset;
    offset += durationFrames;
    return { scene, start, durationFrames, gradient: GRADIENT_PRESETS[idx % GRADIENT_PRESETS.length] };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {musicUrl && <Audio src={musicUrl} volume={0.15} />}

      {sequenceItems.map(({ scene, start, durationFrames, gradient }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <QuoteScene
            text={scene.narration}
            gradient={gradient}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
