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
const HEADLINE_FONT_SIZE = 72;
const BG_COLOR           = "#09090B";
const ACCENT             = "#F59E0B";

function MotivationalScene({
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

  const scale    = spring({ frame, fps, config: { damping: 10, stiffness: 200 }, durationInFrames: 15 });
  const opacity  = interpolate(frame, [0, 10, durationFrames - 10, durationFrames], [0, 1, 1, 0]);
  const imgScale = interpolate(frame, [0, durationFrames], [1.0, 1.12]);

  const words = text.split(" ");
  const wordsPerLine = 4;
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerLine) {
    lines.push(words.slice(i, i + wordsPerLine).join(" "));
  }

  return (
    <AbsoluteFill style={{ backgroundColor: BG_COLOR }}>
      {/* Background image with overlay */}
      <AbsoluteFill style={{ overflow: "hidden", opacity: 0.4 }}>
        <Img
          src={imageUrl}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${imgScale})`,
          }}
        />
      </AbsoluteFill>

      {/* Gradient overlay */}
      <AbsoluteFill
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 60%)",
        }}
      />

      {/* Text */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "0 60px",
          opacity,
        }}
      >
        <div
          style={{
            textAlign: "center",
            transform: `scale(${scale})`,
          }}
        >
          {lines.map((line, i) => (
            <div
              key={i}
              style={{
                fontSize: HEADLINE_FONT_SIZE,
                fontWeight: 900,
                color: i === lines.length - 1 ? ACCENT : "#FFFFFF",
                fontFamily: "Inter, sans-serif",
                lineHeight: 1.1,
                textTransform: "uppercase",
                letterSpacing: "-1px",
                textShadow: "0 4px 16px rgba(0,0,0,0.8)",
              }}
            >
              {line}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Motivational({ scenes, musicUrl }: BaseCompositionProps) {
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
      {musicUrl && <Audio src={musicUrl} volume={0.25} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <MotivationalScene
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
