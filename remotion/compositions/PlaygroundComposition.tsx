import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { BaseCompositionProps } from "../types";

// ─── Constants ───────────────────────────────────────────────────────────────
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1551434678-e076c223a692?w=1080";

// ─── Scene ───────────────────────────────────────────────────────────────────
function Scene({
  scene,
  durationFrames,
}: {
  scene: BaseCompositionProps["scenes"][0];
  durationFrames: number;
}) {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, 8, durationFrames - 8, durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Subtle Ken Burns zoom
  const scale = interpolate(frame, [0, durationFrames], [1, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* Background image */}
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img
          src={scene.imageUrl || FALLBACK_IMAGE}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale})`,
            transformOrigin: "center center",
          }}
        />
      </AbsoluteFill>

      {/* Dark gradient overlay */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, transparent 30%, transparent 60%, rgba(0,0,0,0.8) 100%)",
        }}
      />

      {/* Narration text */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 80,
          paddingLeft: 40,
          paddingRight: 40,
        }}
      >
        <p
          style={{
            color: "#fff",
            fontSize: 52,
            fontWeight: 800,
            fontFamily: "Inter, system-ui, sans-serif",
            textAlign: "center",
            textShadow: "0 2px 12px rgba(0,0,0,0.9)",
            lineHeight: 1.25,
            margin: 0,
          }}
        >
          {scene.narration}
        </p>
      </AbsoluteFill>

      {/* Audio — only render when URL is non-empty */}
      {scene.audioUrl ? <Audio src={scene.audioUrl} /> : null}
    </AbsoluteFill>
  );
}

// ─── Main composition ─────────────────────────────────────────────────────────
export function PlaygroundComposition({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {musicUrl ? <Audio src={musicUrl} volume={0.15} /> : null}

      {scenes.map((scene) => {
        const durationFrames = Math.max(
          Math.round((scene.durationMs / 1000) * fps),
          1
        );
        const start = offset;
        offset += durationFrames;

        return (
          <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
            <Scene scene={scene} durationFrames={durationFrames} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
