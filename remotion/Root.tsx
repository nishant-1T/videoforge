import React from "react";
import { Composition } from "remotion";
import { PlaygroundComposition } from "./compositions/PlaygroundComposition";
import { FacelessYT }  from "./compositions/FacelessYT";
import { QuoteVideo }  from "./compositions/QuoteVideo";
import { Listicle }    from "./compositions/Listicle";
import { ProductDemo } from "./compositions/ProductDemo";
import { RedditStory } from "./compositions/RedditStory";
import { Motivational } from "./compositions/Motivational";
import { Educational }  from "./compositions/Educational";
import { News }         from "./compositions/News";
import { BeforeAfter }  from "./compositions/BeforeAfter";
import { Tutorial }     from "./compositions/Tutorial";
import type { BaseCompositionProps } from "./types";

const DEFAULT_PROPS: BaseCompositionProps = {
  scenes: [
    {
      sceneIndex: 0,
      narration: "Welcome to VideoForge AI — create stunning videos in seconds.",
      visualDescription: "Modern tech office with glowing screens",
      duration: 5,
      imageUrl: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=1080",
      audioUrl: "",
      durationMs: 5000,
      wordTimestamps: [],
    },
    {
      sceneIndex: 1,
      narration: "Powered by the latest AI technology to bring your ideas to life.",
      visualDescription: "Abstract AI network visualization",
      duration: 5,
      imageUrl: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=1080",
      audioUrl: "",
      durationMs: 5000,
      wordTimestamps: [],
    },
  ],
  musicUrl: undefined,
};

// Shared dimensions
const DIMENSIONS = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1":  { width: 1080, height: 1080 },
} as const;

function getDurationInFrames(props: BaseCompositionProps, fps = 30) {
  return props.scenes.reduce((s, scene) => s + Math.round((scene.durationMs / 1000) * fps), 0) || 150;
}

// Remotion Composition requires components typed as LooseComponentType<Record<string, unknown>>,
// which conflicts with our strongly-typed BaseCompositionProps. Cast here is safe because
// Remotion passes defaultProps (which are BaseCompositionProps) at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCompositionType = React.ComponentType<any>;

const COMPOSITIONS: { id: string; component: AnyCompositionType }[] = [
  { id: "PlaygroundComposition", component: PlaygroundComposition },
  { id: "FacelessYT",  component: FacelessYT },
  { id: "QuoteVideo",  component: QuoteVideo },
  { id: "Listicle",    component: Listicle },
  { id: "ProductDemo", component: ProductDemo },
  { id: "RedditStory", component: RedditStory },
  { id: "Motivational", component: Motivational },
  { id: "Educational", component: Educational },
  { id: "News",        component: News },
  { id: "BeforeAfter", component: BeforeAfter },
  { id: "Tutorial",    component: Tutorial },
];

export function RemotionRoot() {
  const fps = 30;
  const { width, height } = DIMENSIONS["9:16"];
  const durationInFrames = getDurationInFrames(DEFAULT_PROPS, fps);

  return (
    <>
      {COMPOSITIONS.map(({ id, component }) => (
        <Composition
          key={id}
          id={id}
          component={component}
          fps={fps}
          width={width}
          height={height}
          durationInFrames={durationInFrames}
          defaultProps={DEFAULT_PROPS}
        />
      ))}
    </>
  );
}
