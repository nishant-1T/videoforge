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

// ─── Constants ──────────────────────────────────────────────────────────────
const CAPTION_FONT_SIZE = 52;
const CAPTION_PADDING = 24;
const CAPTION_BG = "rgba(0,0,0,0.65)";
const IMAGE_SCALE_FROM = 1.0;
const IMAGE_SCALE_TO   = 1.08;
const FPS = 30;

// ─── Caption Component ───────────────────────────────────────────────────────
function Caption({ text, durationMs }: { text: string; durationMs: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round((durationMs / 1000) * fps);
  const words = text.split(" ");

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 120,
        paddingLeft: 32,
        paddingRight: 32,
      }}
    >
      <div
        style={{
          backgroundColor: CAPTION_BG,
          borderRadius: 12,
          padding: `${CAPTION_PADDING / 2}px ${CAPTION_PADDING}px`,
          maxWidth: "90%",
          textAlign: "center",
        }}
      >
        {words.map((word, i) => {
          const wordStart = Math.round((i / words.length) * durationFrames);
          const isActive = frame >= wordStart;
          return (
            <span
              key={i}
              style={{
                color: isActive ? "#FACC15" : "#FFFFFF",
                fontSize: CAPTION_FONT_SIZE,
                fontWeight: 800,
                fontFamily: "Inter, sans-serif",
                marginRight: 8,
                textShadow: "0 2px 4px rgba(0,0,0,0.8)",
                transition: "color 0.1s",
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

// ─── Ken Burns Image ─────────────────────────────────────────────────────────
function KenBurnsImage({ src, durationFrames }: { src: string; durationFrames: number }) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, durationFrames], [IMAGE_SCALE_FROM, IMAGE_SCALE_TO]);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
          transformOrigin: "center center",
        }}
      />
    </AbsoluteFill>
  );
}

// ─── Fade Overlay ────────────────────────────────────────────────────────────
function FadeOverlay({ durationFrames }: { durationFrames: number }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8, durationFrames - 8, durationFrames], [1, 0, 0, 1]);
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#000", opacity }}
    />
  );
}

// ─── Main Composition ────────────────────────────────────────────────────────
export function FacelessYT({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  const sequenceItems = scenes.map((scene) => {
    const durationFrames = Math.round((scene.durationMs / 1000) * fps);
    const start = offset;
    offset += durationFrames;

    return { scene, start, durationFrames };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {musicUrl && (
        <Audio src={musicUrl} volume={0.2} />
      )}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <KenBurnsImage src={scene.imageUrl} durationFrames={durationFrames} />
          <Audio src={scene.audioUrl} />
          <Caption text={scene.narration} durationMs={scene.durationMs} />
          <FadeOverlay durationFrames={durationFrames} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
