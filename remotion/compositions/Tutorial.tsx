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
const BG_COLOR    = "#18181B";
const STEP_COLOR  = "#A78BFA";
const TEXT_COLOR  = "#F4F4F5";
const CARD_BG     = "#27272A";

function TutorialScene({
  text,
  imageUrl,
  stepNumber,
  totalSteps,
  durationFrames,
}: {
  text: string;
  imageUrl: string;
  stepNumber: number;
  totalSteps: number;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const imgSpring = spring({ frame, fps, config: { damping: 18, stiffness: 100 }, durationInFrames: 22 });
  const cardSpring = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 18 }, durationInFrames: 22 });
  const opacity    = interpolate(frame, [0, 6, durationFrames - 6, durationFrames], [0, 1, 1, 0]);
  const imgScale   = interpolate(imgSpring, [0, 1], [0.9, 1.0]);
  const cardY      = interpolate(cardSpring, [0, 1], [40, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_COLOR,
        padding: "48px 40px",
        flexDirection: "column",
        gap: 28,
        opacity,
      }}
    >
      {/* Step indicator strip */}
      <div style={{ display: "flex", gap: 8 }}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 5,
              borderRadius: 3,
              backgroundColor: i < stepNumber ? STEP_COLOR : "rgba(255,255,255,0.15)",
            }}
          />
        ))}
      </div>

      {/* Step label */}
      <div
        style={{
          fontSize: 24,
          fontWeight: 600,
          color: STEP_COLOR,
          fontFamily: "Inter, sans-serif",
          textTransform: "uppercase",
          letterSpacing: "2px",
        }}
      >
        Step {stepNumber} of {totalSteps}
      </div>

      {/* Screenshot frame */}
      <div
        style={{
          borderRadius: 16,
          overflow: "hidden",
          border: "3px solid rgba(167,139,250,0.4)",
          transform: `scale(${imgScale})`,
          flex: 1,
        }}
      >
        <Img
          src={imageUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        {/* "Screen" chrome effect */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 32,
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            paddingLeft: 12,
            gap: 8,
          }}
        >
          {["#FF5F57", "#FFBD2E", "#28CA42"].map((color) => (
            <div
              key={color}
              style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* Instruction card */}
      <div
        style={{
          backgroundColor: CARD_BG,
          borderRadius: 16,
          padding: "20px 24px",
          transform: `translateY(${cardY}px)`,
          borderLeft: `4px solid ${STEP_COLOR}`,
        }}
      >
        <div
          style={{
            fontSize: 38,
            color: TEXT_COLOR,
            fontWeight: 600,
            fontFamily: "Inter, sans-serif",
            lineHeight: 1.35,
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Tutorial({ scenes, musicUrl }: BaseCompositionProps) {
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
      {musicUrl && <Audio src={musicUrl} volume={0.1} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <TutorialScene
            text={scene.narration}
            imageUrl={scene.imageUrl}
            stepNumber={scene.sceneIndex + 1}
            totalSteps={scenes.length}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
