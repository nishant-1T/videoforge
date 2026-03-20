import { db } from "@/lib/db/client";
import { musicTracks } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import type { MusicTrack } from "@/lib/db/schema";

const MOOD_MAP: Record<string, string[]> = {
  // Script mood → music moods
  energetic: ["upbeat", "motivational"],
  upbeat: ["upbeat", "playful"],
  calm: ["calm"],
  dramatic: ["dramatic", "motivational"],
  motivational: ["motivational", "upbeat"],
  inspirational: ["motivational", "calm"],
  serious: ["dramatic", "corporate"],
  educational: ["calm", "corporate"],
  funny: ["playful", "upbeat"],
  emotional: ["calm", "dramatic"],
  corporate: ["corporate", "calm"],
};

export async function selectBackgroundMusic(
  mood: string,
  isPremiumUser = false
): Promise<MusicTrack | null> {
  const targetMoods = MOOD_MAP[mood.toLowerCase()] ?? ["upbeat"];

  for (const targetMood of targetMoods) {
    const conditions = [eq(musicTracks.mood, targetMood), eq(musicTracks.isActive, true)];
    if (!isPremiumUser) {
      conditions.push(eq(musicTracks.isPremium, false));
    }

    const tracks = await db
      .select()
      .from(musicTracks)
      .where(and(...conditions));

    if (tracks.length > 0) {
      // Weighted random — pick randomly from available tracks
      return tracks[Math.floor(Math.random() * tracks.length)];
    }
  }

  // Fallback: any active non-premium track
  const fallback = await db
    .select()
    .from(musicTracks)
    .where(and(eq(musicTracks.isActive, true), eq(musicTracks.isPremium, false)))
    .limit(1);

  return fallback[0] ?? null;
}

// Generate volume ducking keyframes: lower music during speech
export function generateVolumeDucking(
  totalDurationMs: number,
  speechSegments: Array<{ start: number; end: number }>
): Array<{ time: number; volume: number }> {
  const keyframes: Array<{ time: number; volume: number }> = [];
  const FULL_VOLUME = 1.0;
  const DUCKED_VOLUME = 0.15;
  const FADE_MS = 300; // crossfade time

  if (speechSegments.length === 0) {
    return [
      { time: 0, volume: FULL_VOLUME },
      { time: totalDurationMs, volume: FULL_VOLUME },
    ];
  }

  keyframes.push({ time: 0, volume: FULL_VOLUME });

  for (const seg of speechSegments) {
    const fadeInStart = Math.max(0, seg.start - FADE_MS);
    const fadeOutEnd = Math.min(totalDurationMs, seg.end + FADE_MS);

    keyframes.push({ time: fadeInStart, volume: FULL_VOLUME });
    keyframes.push({ time: seg.start, volume: DUCKED_VOLUME });
    keyframes.push({ time: seg.end, volume: DUCKED_VOLUME });
    keyframes.push({ time: fadeOutEnd, volume: FULL_VOLUME });
  }

  keyframes.push({ time: totalDurationMs, volume: FULL_VOLUME });

  // Deduplicate and sort
  return keyframes
    .filter((kf, idx, arr) => idx === 0 || kf.time !== arr[idx - 1].time)
    .sort((a, b) => a.time - b.time);
}
