import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface SceneAsset {
  sceneIndex: number;
  narration: string;
  visualDescription: string;
  duration: number;
  imageUrl: string;
  audioUrl: string;
  durationMs: number;
  wordTimestamps: Array<{ word: string; start: number; end: number }>;
}

const REMOTION_SYSTEM_PROMPT = `You are a Remotion expert. Generate production-quality Remotion React compositions.

CRITICAL RULES (Remotion Agent Skills):
1. CONSTANTS-FIRST: All text, colors, timing must be constants at the top of the component
2. Use spring() and interpolate() for smooth animations
3. Use useCurrentFrame() and useVideoConfig() hooks
4. Never use setTimeout/setInterval — use frame-based timing only
5. All assets must be passed as inputProps
6. Use AbsoluteFill for full-screen layers
7. Sequence/Series for scene timing
8. Keep animations smooth: spring({ fps, frame, config: { damping: 12 }})
9. Captions must use word-level timestamps for karaoke effect
10. Export the component as default export with typed props

COMPONENT STRUCTURE:
\`\`\`typescript
// CONSTANTS
const FONT_SIZE = 48;
const PRIMARY_COLOR = '#6366f1';
// ... other constants

interface Props {
  scenes: SceneData[];
  musicUrl?: string;
  aspectRatio: string;
}

export default function VideoComposition({ scenes, musicUrl }: Props) {
  const { fps } = useVideoConfig();
  // ...
}
\`\`\`

Return ONLY the TypeScript component code. No markdown fences. No explanations.`;

export async function generateAnimationCode(
  compositionName: string,
  scenes: SceneAsset[],
  metadata: {
    mood: string;
    pacing: string;
    aspectRatio: string;
    musicUrl?: string;
    musicDuckingKeyframes?: Array<{ time: number; volume: number }>;
  }
): Promise<string> {
  const sceneSummary = scenes
    .map(
      (s, i) =>
        `Scene ${i + 1}: ${s.durationMs}ms | narration: "${s.narration.slice(0, 80)}" | image: ${s.imageUrl}`
    )
    .join("\n");

  const totalDurationMs = scenes.reduce((sum, s) => sum + s.durationMs, 0);
  const totalFrames = Math.ceil((totalDurationMs / 1000) * 30);

  const prompt = `Generate a Remotion composition named "${compositionName}".

Composition details:
- Total duration: ${totalFrames} frames at 30fps (${totalDurationMs}ms)
- Aspect ratio: ${metadata.aspectRatio}
- Mood: ${metadata.mood}
- Pacing: ${metadata.pacing}

Scenes:
${sceneSummary}

Scene data (pass as inputProps):
${JSON.stringify(
  scenes.map((s) => ({
    sceneIndex: s.sceneIndex,
    narration: s.narration,
    imageUrl: s.imageUrl,
    audioUrl: s.audioUrl,
    durationMs: s.durationMs,
    wordTimestamps: s.wordTimestamps,
  })),
  null,
  2
)}

${metadata.musicUrl ? `Background music: ${metadata.musicUrl}` : "No background music"}

Requirements:
1. Show each scene's image as background (fill, cover)
2. Play each scene's audio (use <Audio> component)
3. Animate narration text as karaoke captions using word timestamps
4. Caption style: white text, bold, with subtle drop shadow, positioned at bottom 20%
5. Smooth transitions between scenes (fade in 0.3s, fade out 0.3s)
6. Overall tone should match "${metadata.mood}" mood
${metadata.musicUrl ? `7. Include background music with volume ducking keyframes: ${JSON.stringify(metadata.musicDuckingKeyframes?.slice(0, 5))}...` : ""}

Use these Remotion imports:
import { AbsoluteFill, Audio, Img, Sequence, spring, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';`;

  let lastCode = "";
  let lastError = "";

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const errorContext =
        lastError && attempt > 0
          ? `\n\nThe previous attempt had this error: ${lastError}\nFix the code accordingly.`
          : "";

      const prevCodeContext =
        lastCode && attempt > 0
          ? `\n\nPrevious attempt (fix this code):\n${lastCode}`
          : "";

      const response = await client.messages.create({
        model: "claude-opus-4-5",
        max_tokens: 4000,
        system: REMOTION_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: prompt + errorContext + prevCodeContext,
          },
        ],
      });

      let code =
        response.content[0].type === "text" ? response.content[0].text : "";

      // Strip markdown fences
      code = code.replace(/```(?:typescript|tsx|ts|jsx|js)?\n?/g, "").replace(/```$/gm, "").trim();

      // Validate it has expected structure
      if (!code.includes("export default") || !code.includes("useCurrentFrame")) {
        throw new Error("Generated code missing required Remotion patterns");
      }

      return code;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`Animation generation attempt ${attempt + 1} failed:`, lastError);

      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      }
    }
  }

  // Return a minimal fallback composition
  return generateFallbackComposition(compositionName, scenes, metadata);
}

function generateFallbackComposition(
  name: string,
  scenes: SceneAsset[],
  metadata: { aspectRatio: string }
): string {
  const totalMs = scenes.reduce((s, sc) => s + sc.durationMs, 0);
  const totalFrames = Math.ceil((totalMs / 1000) * 30);

  return `import { AbsoluteFill, Audio, Img, Sequence, interpolate, useCurrentFrame } from 'remotion';

// Auto-generated fallback composition
const TOTAL_FRAMES = ${totalFrames};

interface SceneData {
  sceneIndex: number;
  narration: string;
  imageUrl: string;
  audioUrl: string;
  durationMs: number;
}

interface Props {
  scenes: SceneData[];
}

export default function ${name}({ scenes }: Props) {
  const frame = useCurrentFrame();
  let startFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {scenes.map((scene, i) => {
        const sceneDurationFrames = Math.ceil((scene.durationMs / 1000) * 30);
        const sceneStart = scenes.slice(0, i).reduce((sum, s) => sum + Math.ceil((s.durationMs / 1000) * 30), 0);
        const opacity = interpolate(frame, [sceneStart, sceneStart + 9, sceneStart + sceneDurationFrames - 9, sceneStart + sceneDurationFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return (
          <Sequence key={i} from={sceneStart} durationInFrames={sceneDurationFrames}>
            <AbsoluteFill style={{ opacity }}>
              <Img src={scene.imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <Audio src={scene.audioUrl} />
              <AbsoluteFill style={{ display: 'flex', alignItems: 'flex-end', padding: '10%' }}>
                <p style={{ color: '#fff', fontSize: 36, fontWeight: 700, textAlign: 'center', textShadow: '0 2px 8px rgba(0,0,0,0.8)', lineHeight: 1.3 }}>
                  {scene.narration}
                </p>
              </AbsoluteFill>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}`;
}
