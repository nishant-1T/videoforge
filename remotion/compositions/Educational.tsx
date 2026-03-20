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
const BG_COLOR    = "#0F172A";
const PANEL_COLOR = "#1E293B";
const ACCENT      = "#38BDF8";
const TEXT_WHITE  = "#F8FAFC";

function EducationalScene({
  text,
  imageUrl,
  sceneIndex,
  totalScenes,
  durationFrames,
}: {
  text: string;
  imageUrl: string;
  sceneIndex: number;
  totalScenes: number;
  durationFrames: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress      = (sceneIndex + 1) / totalScenes;
  const panelSpring   = spring({ frame, fps, config: { damping: 20 }, durationInFrames: 18 });
  const imgSlide      = interpolate(spring({ frame, fps, config: { damping: 22 }, durationInFrames: 20 }), [0, 1], [300, 0]);
  const opacity       = interpolate(frame, [0, 8, durationFrames - 8, durationFrames], [0, 1, 1, 0]);

  const chapterLabel = `Chapter ${sceneIndex + 1} of ${totalScenes}`;

  return (
    <AbsoluteFill style={{ backgroundColor: BG_COLOR, opacity }}>
      {/* Top progress bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 5,
          backgroundColor: "rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${interpolate(panelSpring, [0, 1], [0, progress * 100])}%`,
            backgroundColor: ACCENT,
          }}
        />
      </div>

      {/* Split layout: image left, text right */}
      <AbsoluteFill
        style={{
          flexDirection: "row",
          padding: "60px 48px",
          gap: 32,
          alignItems: "center",
        }}
      >
        {/* Image panel */}
        <div
          style={{
            transform: `translateX(${imgSlide}px)`,
            flex: 1,
            borderRadius: 20,
            overflow: "hidden",
            aspectRatio: "1/1",
            flexShrink: 0,
          }}
        >
          <Img
            src={imageUrl}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>

        {/* Text panel */}
        <div style={{ flex: 1, flexDirection: "column", display: "flex", gap: 16 }}>
          <div
            style={{
              fontSize: 22,
              color: ACCENT,
              fontWeight: 600,
              fontFamily: "Inter, sans-serif",
              textTransform: "uppercase",
              letterSpacing: "2px",
            }}
          >
            {chapterLabel}
          </div>
          <div
            style={{
              fontSize: 42,
              color: TEXT_WHITE,
              fontWeight: 700,
              fontFamily: "Inter, sans-serif",
              lineHeight: 1.3,
            }}
          >
            {text}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Educational({ scenes, musicUrl }: BaseCompositionProps) {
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
          <EducationalScene
            text={scene.narration}
            imageUrl={scene.imageUrl}
            sceneIndex={scene.sceneIndex}
            totalScenes={scenes.length}
            durationFrames={durationFrames}
          />
          <Audio src={scene.audioUrl} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
