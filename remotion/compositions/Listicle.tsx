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
const ITEM_FONT_SIZE   = 48;
const NUMBER_FONT_SIZE = 80;
const BG_COLOR         = "#0F172A";
const ACCENT_COLOR     = "#6366F1";
const TEXT_COLOR       = "#F1F5F9";

function ListicleScene({
  itemNumber,
  text,
  totalItems,
  durationFrames,
}: {
  itemNumber: number;
  text: string;
  totalItems: number;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideIn  = spring({ frame, fps, config: { damping: 18, stiffness: 120 }, durationInFrames: 25 });
  const numberX  = interpolate(slideIn, [0, 1], [-200, 0]);
  const textX    = interpolate(spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 18 }, durationInFrames: 25 }), [0, 1], [200, 0]);
  const progress = itemNumber / totalItems;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_COLOR,
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "0 80px",
      }}
    >
      {/* Progress bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 6,
          width: `${progress * 100}%`,
          backgroundColor: ACCENT_COLOR,
          borderRadius: "0 4px 4px 0",
        }}
      />

      {/* Number */}
      <div
        style={{
          transform: `translateX(${numberX}px)`,
          fontSize: NUMBER_FONT_SIZE,
          fontWeight: 900,
          color: ACCENT_COLOR,
          fontFamily: "Inter, sans-serif",
          lineHeight: 1,
        }}
      >
        {String(itemNumber).padStart(2, "0")}
      </div>

      {/* Divider */}
      <div
        style={{
          width: 60,
          height: 4,
          backgroundColor: ACCENT_COLOR,
          borderRadius: 2,
          margin: "16px 0",
        }}
      />

      {/* Text */}
      <div
        style={{
          transform: `translateX(${textX}px)`,
          fontSize: ITEM_FONT_SIZE,
          fontWeight: 600,
          color: TEXT_COLOR,
          fontFamily: "Inter, sans-serif",
          lineHeight: 1.4,
          maxWidth: "85%",
        }}
      >
        {text}
      </div>

      {/* Bottom item count */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          right: 80,
          fontSize: 28,
          color: "rgba(255,255,255,0.3)",
          fontFamily: "Inter, sans-serif",
        }}
      >
        {itemNumber}/{totalItems}
      </div>
    </AbsoluteFill>
  );
}

export function Listicle({ scenes, musicUrl }: BaseCompositionProps) {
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
      {musicUrl && <Audio src={musicUrl} volume={0.15} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <ListicleScene
            itemNumber={scene.sceneIndex + 1}
            text={scene.narration}
            totalItems={scenes.length}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
