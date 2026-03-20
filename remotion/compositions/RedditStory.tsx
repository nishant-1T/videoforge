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
const REDDIT_BG      = "#DAE0E6";
const CARD_BG        = "#FFFFFF";
const REDDIT_ORANGE  = "#FF4500";
const TEXT_DARK      = "#1C1C1C";
const UPVOTE_COLOR   = "#FF4500";

function UpvoteIcon() {
  return (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: "50%",
        backgroundColor: UPVOTE_COLOR,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "#FFF",
        fontWeight: 900,
        fontSize: 18,
      }}
    >
      ▲
    </div>
  );
}

function RedditScene({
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

  const cardY = interpolate(
    spring({ frame, fps, config: { damping: 18 }, durationInFrames: 20 }),
    [0, 1],
    [80, 0]
  );
  const opacity = interpolate(frame, [0, 8, durationFrames - 8, durationFrames], [0, 1, 1, 0]);

  const upvotes = Math.floor(1200 + sceneIndex * 847);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: REDDIT_BG,
        justifyContent: "center",
        alignItems: "center",
        padding: "60px 32px",
        opacity,
      }}
    >
      {/* Background image faint */}
      <AbsoluteFill style={{ opacity: 0.08 }}>
        <Img src={imageUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>

      {/* Reddit card */}
      <div
        style={{
          backgroundColor: CARD_BG,
          borderRadius: 8,
          padding: "24px",
          width: "92%",
          transform: `translateY(${cardY}px)`,
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
        }}
      >
        {/* Subreddit header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              backgroundColor: REDDIT_ORANGE,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              color: "#FFF",
              fontWeight: 900,
              fontSize: 18,
            }}
          >
            r
          </div>
          <div style={{ fontWeight: 700, fontSize: 22, color: TEXT_DARK, fontFamily: "Inter, sans-serif" }}>
            r/TrueOffMyChest
          </div>
          <div style={{ fontSize: 18, color: "#878A8C", marginLeft: 4, fontFamily: "Inter, sans-serif" }}>
            • 4h ago
          </div>
        </div>

        {/* Post text */}
        <div
          style={{
            fontSize: 36,
            color: TEXT_DARK,
            fontFamily: "Noto Sans, Inter, sans-serif",
            lineHeight: 1.4,
            marginBottom: 20,
            fontWeight: 500,
          }}
        >
          {text}
        </div>

        {/* Actions bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            paddingTop: 12,
            borderTop: "1px solid #EDEFF1",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <UpvoteIcon />
            <span style={{ fontWeight: 700, fontSize: 22, color: UPVOTE_COLOR, fontFamily: "Inter, sans-serif" }}>
              {upvotes.toLocaleString()}
            </span>
          </div>
          <div style={{ fontSize: 22, color: "#878A8C", fontFamily: "Inter, sans-serif" }}>
            💬 {Math.floor(upvotes * 0.08)} comments
          </div>
          <div style={{ fontSize: 22, color: "#878A8C", fontFamily: "Inter, sans-serif" }}>
            🔗 Share
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function RedditStory({ scenes, musicUrl }: BaseCompositionProps) {
  const { fps } = useVideoConfig();

  let offset = 0;
  const sequenceItems = scenes.map((scene) => {
    const durationFrames = Math.round((scene.durationMs / 1000) * fps);
    const start = offset;
    offset += durationFrames;
    return { scene, start, durationFrames };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: REDDIT_BG }}>
      {musicUrl && <Audio src={musicUrl} volume={0.12} />}

      {sequenceItems.map(({ scene, start, durationFrames }) => (
        <Sequence key={scene.sceneIndex} from={start} durationInFrames={durationFrames}>
          <RedditStory_ // eslint-disable-line @typescript-eslint/no-use-before-define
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

// Internal alias to avoid naming conflict in the Sequence loop
const RedditStory_ = RedditScene;
