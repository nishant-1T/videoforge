# VideoForge AI — Video Generation Pipeline Deep Dive

## Overview

The video generation pipeline is the core of VideoForge AI. It transforms a text prompt into a fully rendered MP4 video through a series of AI calls, asset generation steps, and cloud rendering.

---

## Pipeline Entry Point

### tRPC: `videos.generate`

**File:** `src/server/trpc/routers/videos.ts`

1. Validate input (Zod schema)
2. Check user has sufficient credits
3. Begin DB transaction:
   - Deduct credits from `users.creditsBalance`
   - Insert `creditTransactions` row (type: `video_render`)
   - Insert `videos` row (status: `generating`)
4. Enqueue job to BullMQ `video-pipeline` queue
5. Return `{ videoId }`

---

## BullMQ Worker

**File:** `src/workers/pipelineOrchestrator.ts`

The worker picks up jobs from the `video-pipeline` queue (concurrency: 3).

### Step 1 — Script Generation

**File:** `src/lib/ai/scriptGenerator.ts`

```
Input: prompt, templateId, aspectRatio, language, durationSec
↓
Claude (claude-opus-4-5)
↓
Output: {
  title: string,
  hook: string,
  scenes: [
    {
      index: number,
      narration: string,        // Text for TTS
      visualDescription: string, // Prompt for image gen
      durationSec: number,
      textOverlay?: string       // Caption text
    }
  ],
  cta: string,
  mood: string                  // Used for music matching
}
```

The script is saved to `videos.script` in the DB.

---

### Step 2 — Parallel Asset Generation

For each scene, TTS and image generation run in parallel:

#### 2a. Text-to-Speech

**File:** `src/lib/ai/tts.ts`

**English path:**
```
ElevenLabs API (eleven_flash_v2_5 model)
Input: scene.narration, voiceId
↓
Output: MP3 audio buffer + word-level timestamps
↓
Upload to R2: videos/{userId}/{videoId}/audio-{n}.mp3
↓
Insert videoAssets row (type: audio, source: elevenlabs)
```

**Indian languages path:**
```
Sarvam AI API
Input: scene.narration, languageCode
↓
Output: MP3 audio buffer
↓
Upload to R2: videos/{userId}/{videoId}/audio-{n}.mp3
↓
Insert videoAssets row (type: audio, source: sarvam)
```

Word timestamps (ElevenLabs only) are stored in `videoAssets.metadata.wordTimestamps` and later used by Remotion for karaoke captions.

---

#### 2b. Scene Image Generation

**File:** `src/lib/ai/imageGenerator.ts`

```
Replicate API (Flux model)
Input: scene.visualDescription + ", cinematic, 4K, high quality"
↓
Output: Image URL (Replicate CDN)
↓
Download + Upload to R2: videos/{userId}/{videoId}/scene-{n}.jpg
↓
Insert videoAssets row (type: image, source: flux)
```

---

### Step 3 — Music Selection

**File:** `src/lib/ai/musicSelector.ts`

```
Input: script.mood, user plan (premium/free)
↓
Query musicTracks table: WHERE mood = script.mood AND (isPremium = false OR user.isPaid)
↓
Select best match (by mood priority)
↓
Generate volume ducking keyframes:
  - Timeline based on TTS audio durations per scene
  - Music volume: 0.8 (between speech) → 0.2 (during speech)
  - Returns: { trackUrl, duckingKeyframes: [{frame, volume}] }
```

---

### Step 4 — Animation Code Generation

**File:** `src/lib/ai/animationGenerator.ts`

This is the most sophisticated step. Claude generates actual Remotion React code.

```
Input:
  - scenes[] with narration, duration, imageUrl, audioUrl
  - wordTimestamps[] per scene (from ElevenLabs)
  - musicUrl + duckingKeyframes
  - templateName (e.g., "FacelessYT")
  - aspectRatio, resolution
↓
Claude (claude-opus-4-5)
↓
Output: Complete Remotion JSX component string

The generated code:
  - Imports from remotion (Sequence, Audio, Img, interpolate, useCurrentFrame)
  - Defines total duration (sum of all scene durations * fps)
  - For each scene:
    - <Sequence from={sceneStart} durationInFrames={sceneDuration}>
      - <Img src={imageUrl} with Ken Burns zoom animation>
      - Karaoke captions (word by word using wordTimestamps)
      - <Audio src={audioUrl}>
    </Sequence>
  - Background <Audio src={musicUrl} volume={duckingKeyframes}>
```

---

### Step 5 — Remotion Lambda Render

**File:** `src/lib/remotion/lambda.ts`

```
1. uploadCompositionToS3(generatedCode)
   → Uploads JSX code to REMOTION_LAMBDA_S3_BUCKET
   → Returns composition S3 key

2. renderMediaOnLambda({
     functionName: REMOTION_LAMBDA_FUNCTION_NAME,
     region: AWS_REGION,
     serveUrl: REMOTION_SERVE_URL,
     composition: compositionId,
     inputProps: {
       scenes, imageUrls, audioUrls, musicUrl,
       duckingKeyframes, aspectRatio, resolution
     },
     codec: "h264",
     imageFormat: "jpeg",
     maxRetries: 2
   })
   → Returns: { renderId, bucketName }

3. Update videos.renderId in DB

4. Poll render progress (every 5 seconds, max 10 minutes):
   getRenderProgress({ renderId, bucketName })
   → Returns: { progress: 0-1, done: boolean, outputFile?: string }
```

---

### Step 6 — Finalization

```
1. Download rendered MP4 from Lambda output S3 path
2. Upload to R2: videos/{userId}/{videoId}/final.mp4
3. Generate thumbnail (first frame or mid-frame)
4. Upload thumbnail to R2: videos/{userId}/{videoId}/thumbnail.jpg
5. Update videos row:
   - status: "completed"
   - videoUrl: R2 public URL
   - thumbnailUrl: R2 thumbnail URL
   - storageKey: R2 key
   - fileSizeBytes: file size
   - durationSec: actual duration
```

---

## Error Handling

At each step, failures update the video record:

```
videos.status = "failed"
videos.errorMessage = "Step X failed: {reason}"
```

Users see the failure in the dashboard and can choose to re-render.

**Re-render cost:** 3 credits (vs. 10 for new generation)

---

## Job Progress Tracking

BullMQ jobs report progress via `job.updateProgress(percent)`:

| Phase | Progress |
|---|---|
| Script generation | 10% |
| Asset generation start | 20% |
| Asset generation complete | 50% |
| Music selected | 55% |
| Animation code generated | 65% |
| Render triggered | 70% |
| Render polling | 70% → 95% (based on Lambda progress) |
| Finalization | 98% |
| Complete | 100% |

The dashboard can poll `videos.get` to check current status.

---

## Remotion Compositions

### Template Architecture

Each template in `remotion/compositions/` is a React component:

```tsx
// Example: FacelessYT.tsx
export const FacelessYT: React.FC<VideoProps> = ({
  scenes,
  audioUrls,
  imageUrls,
  musicUrl,
  wordTimestamps,
  duckingKeyframes,
  aspectRatio
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill>
      {/* Background music */}
      <Audio src={musicUrl} volume={interpolateVolume(frame, duckingKeyframes)} />

      {/* Scenes */}
      {scenes.map((scene, i) => (
        <Sequence key={i} from={scene.startFrame} durationInFrames={scene.frames}>
          {/* Ken Burns image */}
          <Img src={imageUrls[i]} style={kenBurnsStyle(frame, scene)} />
          {/* TTS audio */}
          <Audio src={audioUrls[i]} />
          {/* Karaoke captions */}
          <KaraokeCaptions words={wordTimestamps[i]} frame={frame} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
```

### Supported Aspect Ratios & Resolutions

| Aspect Ratio | Width | Height | Use Case |
|---|---|---|---|
| `9:16` | 1080px | 1920px | YouTube Shorts, TikTok, Instagram Reels |
| `1:1` | 1080px | 1080px | Instagram Square, LinkedIn |
| `16:9` | 1920px | 1080px | YouTube Standard, LinkedIn |

---

## Timing Calculation

```
Total video duration = sum of all scene.durationSec
Frame rate = 30 fps
Total frames = totalDurationSec × 30

Scene start frame[i] = sum(scene[0..i-1].durationSec) × 30
Scene duration frames[i] = scene[i].durationSec × 30
```

TTS audio duration (in seconds) is used to set `scene.durationSec`, ensuring audio and visuals are synchronized.
