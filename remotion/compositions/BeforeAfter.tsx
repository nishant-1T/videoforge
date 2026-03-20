import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { BaseCompositionProps } from "../types";

// ─── Constants ───────────────────────────────────────────────────────────────
const BG_DARK    = "#09090B";
const RED_LABEL  = "#EF4444";
const GREEN_LABEL = "#22C55E";

function BeforeAfterScene({
  text,
  imageUrl,
  durationFrames,
}: {
  text: string;
  imageUrl: string;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Wipe divider moves from left to right over first 40 frames, then stays
  const wipeProgress = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 80 },
    durationInFrames: 40,
  });
  const dividerX = interpolate(wipeProgress, [0, 1], [0, 50]);

  const opacity = interpolate(frame, [0, 8, durationFrames - 8, durationFrames], [0, 1, 1, 0]);
  const textY   = interpolate(
    spring({ frame, fps, config: { damping: 20 }, durationInFrames: 20 }),
    [0, 1],
    [30, 0]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK, opacity }}>
      {/* Full image */}
      <AbsoluteFill>
        <Img
          src={imageUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(100%)" }}
        />
      </AbsoluteFill>

      {/* Color half (clip using overflow hidden div) */}
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: `${dividerX}%` }}>
          <Img
            src={imageUrl}
            style={{ width: "100vw", height: "100%", objectFit: "cover", position: "absolute", left: 0 }}
          />
        </div>
      </AbsoluteFill>

      {/* Divider line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${dividerX}%`,
          width: 4,
          backgroundColor: "#FFF",
          boxShadow: "0 0 12px rgba(255,255,255,0.8)",
        }}
      />

      {/* Labels */}
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 24,
          backgroundColor: RED_LABEL,
          color: "#FFF",
          fontWeight: 800,
          fontSize: 30,
          padding: "8px 18px",
          borderRadius: 8,
          fontFamily: "Inter, sans-serif",
        }}
      >
        BEFORE
      </div>
      <div
        style={{
          position: "absolute",
          top: 60,
          right: 24,
          backgroundColor: GREEN_LABEL,
          color: "#FFF",
          fontWeight: 800,
          fontSize: 30,
          padding: "8px 18px",
          borderRadius: 8,
          fontFamily: "Inter, sans-serif",
        }}
      >
        AFTER
      </div>

      {/* Caption */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 32,
          right: 32,
          transform: `translateY(${textY}px)`,
          backgroundColor: "rgba(0,0,0,0.75)",
          borderRadius: 12,
          padding: "18px 24px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            color: "#FFF",
            fontSize: 40,
            fontWeight: 700,
            fontFamily: "Inter, sans-serif",
            lineHeight: 1.3,
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function BeforeAfter({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  const sequenceItems = scenes.map((scene) => {
    const durationFrames = Math.round((scene.durationMs / 1000) * fps);
    const start = offset;
    offset += durationFrames;
    return { scene, start, durationFrames };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      {musicUrl && <Audio src={musicUrl} volume={0.15} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <BeforeAfterScene
            text={scene.narration}
            imageUrl={scene.imageUrl}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
