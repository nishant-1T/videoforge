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
const BG_DARK       = "#111827";
const RED_ACCENT    = "#EF4444";
const TICKER_BG     = "#1F2937";
const TEXT_WHITE    = "#F9FAFB";
const TICKER_SPEED  = 3; // px per frame

function NewsTicker({ text, frame }: { text: string; frame: number }) {
  const x = -(frame * TICKER_SPEED) % (text.length * 24 + 400);
  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: 60,
        backgroundColor: RED_ACCENT,
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          transform: `translateX(${x + 400}px)`,
          whiteSpace: "nowrap",
          color: "#FFF",
          fontSize: 28,
          fontWeight: 700,
          fontFamily: "Inter, sans-serif",
          letterSpacing: "1px",
        }}
      >
        {"● " + text + " ● " + text + " ● " + text}
      </div>
    </div>
  );
}

function NewsScene({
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

  const headerSlide = interpolate(
    spring({ frame, fps, config: { damping: 20 }, durationInFrames: 15 }),
    [0, 1],
    [-120, 0]
  );
  const opacity = interpolate(frame, [0, 8, durationFrames - 8, durationFrames], [0, 1, 1, 0]);

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK, opacity }}>
      {/* Main image */}
      <AbsoluteFill>
        <Img
          src={imageUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.6 }}
        />
      </AbsoluteFill>

      {/* Top header bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 72,
          backgroundColor: RED_ACCENT,
          transform: `translateY(${headerSlide}px)`,
          display: "flex",
          alignItems: "center",
          padding: "0 32px",
          gap: 16,
        }}
      >
        <div
          style={{
            backgroundColor: "#FFF",
            color: RED_ACCENT,
            fontWeight: 900,
            fontSize: 22,
            padding: "4px 14px",
            borderRadius: 4,
            fontFamily: "Inter, sans-serif",
          }}
        >
          BREAKING
        </div>
        <div
          style={{
            color: "#FFF",
            fontWeight: 700,
            fontSize: 26,
            fontFamily: "Inter, sans-serif",
          }}
        >
          NewsFlash
        </div>
      </div>

      {/* Lower third */}
      <div
        style={{
          position: "absolute",
          bottom: 72,
          left: 0,
          right: 0,
          backgroundColor: "rgba(0,0,0,0.85)",
          padding: "24px 40px",
        }}
      >
        <div
          style={{
            fontSize: 46,
            fontWeight: 800,
            color: TEXT_WHITE,
            fontFamily: "Inter, sans-serif",
            lineHeight: 1.2,
          }}
        >
          {text}
        </div>
      </div>

      <NewsTicker text={text} frame={frame} />
    </AbsoluteFill>
  );
}

export function News({ scenes, musicUrl }: BaseCompositionProps) {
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
      {musicUrl && <Audio src={musicUrl} volume={0.1} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <NewsScene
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
