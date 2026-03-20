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
const BG_COLOR      = "#FAFAFA";
const ACCENT_COLOR  = "#6366F1";
const TEXT_DARK     = "#111827";
const TEXT_LIGHT    = "#6B7280";
const CARD_RADIUS   = 24;

function ProductScene({
  text,
  imageUrl,
  sceneIndex,
  durationFrames,
}: {
  text: string;
  imageUrl: string;
  sceneIndex: number;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const imgSpring = spring({ frame, fps, config: { damping: 20 }, durationInFrames: 20 });
  const textSpring = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 20 }, durationInFrames: 20 });

  const imgY   = interpolate(imgSpring, [0, 1], [60, 0]);
  const textY  = interpolate(textSpring, [0, 1], [40, 0]);
  const opacity = interpolate(frame, [0, 10, durationFrames - 8, durationFrames], [0, 1, 1, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_COLOR,
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "60px 48px",
        opacity,
      }}
    >
      {/* Product image */}
      <div
        style={{
          transform: `translateY(${imgY}px)`,
          borderRadius: CARD_RADIUS,
          overflow: "hidden",
          boxShadow: "0 24px 80px rgba(0,0,0,0.15)",
          width: "85%",
          aspectRatio: "4/3",
          marginBottom: 40,
        }}
      >
        <Img
          src={imageUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>

      {/* Text */}
      <div
        style={{
          transform: `translateY(${textY}px)`,
          textAlign: "center",
          maxWidth: "90%",
        }}
      >
        <div
          style={{
            fontSize: 44,
            fontWeight: 700,
            color: TEXT_DARK,
            fontFamily: "Inter, sans-serif",
            lineHeight: 1.3,
            marginBottom: 12,
          }}
        >
          {text}
        </div>
        <div
          style={{
            width: 48,
            height: 4,
            backgroundColor: ACCENT_COLOR,
            borderRadius: 2,
            margin: "0 auto",
          }}
        />
      </div>

      {/* Scene indicator dots */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          flexDirection: "row",
          display: "flex",
          gap: 8,
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: i === sceneIndex % 4 ? 24 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: i === sceneIndex % 4 ? ACCENT_COLOR : "#CBD5E1",
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
}

export function ProductDemo({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  const sequenceItems = scenes.map((scene) => {
    const durationFrames = Math.round((scene.durationMs / 1000) * fps);
    const start = offset;
    offset += durationFrames;
    return { scene, start, durationFrames };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: BG_COLOR }}>
      {musicUrl && <Audio src={musicUrl} volume={0.12} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <ProductScene
            text={scene.narration}
            imageUrl={scene.imageUrl}
            sceneIndex={scene.sceneIndex}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
