import axios from "axios";
import { uploadFile, storageKeys } from "@/lib/storage/r2";

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface TTSResult {
  audioUrl: string;
  storageKey: string;
  durationMs: number;
  wordTimestamps: WordTimestamp[];
}

// ─── ElevenLabs (English) ─────────────────────────────────────────────────────

const ELEVENLABS_API = "https://api.elevenlabs.io/v1";

export const ELEVENLABS_VOICES = [
  { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel", gender: "female", accent: "American" },
  { id: "AZnzlk1XvdvUeBnXmlld", name: "Domi", gender: "female", accent: "American" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Bella", gender: "female", accent: "American" },
  { id: "ErXwobaYiN019PkySvjV", name: "Antoni", gender: "male", accent: "American" },
  { id: "MF3mGyEYCl7XYWbV9V6O", name: "Elli", gender: "female", accent: "American" },
  { id: "TxGEqnHWrfWFTfGW9XjX", name: "Josh", gender: "male", accent: "American" },
  { id: "VR6AewLTigWG4xSOukaG", name: "Arnold", gender: "male", accent: "American" },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam", gender: "male", accent: "American" },
  { id: "yoZ06aMxZJJ28mfd3POQ", name: "Sam", gender: "male", accent: "American" },
  { id: "jBpfuIE2acCO8z3wKNLl", name: "Freya", gender: "female", accent: "American" },
] as const;

export const DEFAULT_VOICE_ID = ELEVENLABS_VOICES[0].id;

export async function generateElevenLabsTTS(
  videoId: string,
  sceneIndex: number,
  userId: string,
  text: string,
  voiceId: string = DEFAULT_VOICE_ID
): Promise<TTSResult> {
  const response = await axios.post(
    `${ELEVENLABS_API}/text-to-speech/${voiceId}/with-timestamps`,
    {
      text,
      model_id: "eleven_flash_v2_5",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.0,
        use_speaker_boost: true,
      },
    },
    {
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
      },
      responseType: "json",
    }
  );

  const { audio_base64, alignment } = response.data;
  const audioBuffer = Buffer.from(audio_base64, "base64");
  const key = storageKeys.sceneAudio(userId, videoId, sceneIndex);
  const audioUrl = await uploadFile(key, audioBuffer, "audio/mpeg");

  // Calculate duration from last character timestamp
  const chars = alignment?.characters ?? [];
  const lastChar = chars[chars.length - 1];
  const durationMs = lastChar ? Math.ceil(lastChar.end_time * 1000) : 0;

  // Map character-level alignment to word-level timestamps
  const wordTimestamps = buildWordTimestamps(
    alignment?.characters ?? [],
    alignment?.character_start_times_seconds ?? [],
    alignment?.character_end_times_seconds ?? []
  );

  return { audioUrl, storageKey: key, durationMs, wordTimestamps };
}

function buildWordTimestamps(
  characters: string[],
  starts: number[],
  ends: number[]
): WordTimestamp[] {
  const timestamps: WordTimestamp[] = [];
  let currentWord = "";
  let wordStart = 0;

  for (let i = 0; i < characters.length; i++) {
    const char = characters[i];
    if (char === " " || i === characters.length - 1) {
      if (i === characters.length - 1 && char !== " ") currentWord += char;
      if (currentWord.trim()) {
        timestamps.push({
          word: currentWord.trim(),
          start: wordStart,
          end: ends[i - 1] ?? ends[i] ?? 0,
        });
      }
      currentWord = "";
      wordStart = starts[i + 1] ?? 0;
    } else {
      if (!currentWord) wordStart = starts[i] ?? 0;
      currentWord += char;
    }
  }

  return timestamps;
}

// ─── Sarvam AI (Indian Languages) ────────────────────────────────────────────

const SARVAM_VOICES: Record<string, string> = {
  hi: "meera",    // Hindi
  ta: "arjun",    // Tamil
  te: "amol",     // Telugu
  mr: "meera",    // Marathi
  bn: "meera",    // Bengali
  kn: "amol",     // Kannada
  ml: "meera",    // Malayalam
  gu: "meera",    // Gujarati
  pa: "amol",     // Punjabi
  or: "meera",    // Odia
  "en-IN": "meera", // Indian English
};

export async function generateSarvamTTS(
  videoId: string,
  sceneIndex: number,
  userId: string,
  text: string,
  language: string
): Promise<TTSResult> {
  const speaker = SARVAM_VOICES[language] ?? "meera";

  const response = await axios.post(
    "https://api.sarvam.ai/text-to-speech",
    {
      inputs: [text],
      target_language_code: language,
      speaker,
      model: "bulbul:v1",
      pitch: 0,
      pace: 1.0,
      loudness: 1.5,
      enable_preprocessing: true,
    },
    {
      headers: {
        "api-subscription-key": process.env.SARVAM_API_KEY,
        "Content-Type": "application/json",
      },
    }
  );

  const audioBase64 = response.data?.audios?.[0];
  if (!audioBase64) throw new Error("Sarvam TTS returned no audio");

  const audioBuffer = Buffer.from(audioBase64, "base64");
  const key = storageKeys.sceneAudio(userId, videoId, sceneIndex);
  const audioUrl = await uploadFile(key, audioBuffer, "audio/wav");

  // Sarvam doesn't provide timestamps — estimate from audio duration
  const durationMs = estimateDurationMs(audioBuffer);

  return { audioUrl, storageKey: key, durationMs, wordTimestamps: [] };
}

function estimateDurationMs(wavBuffer: Buffer): number {
  // WAV header: bytes 24-27 = sample rate, bytes 34-35 = bits per sample, bytes 22-23 = channels
  try {
    const sampleRate = wavBuffer.readUInt32LE(24);
    const bitsPerSample = wavBuffer.readUInt16LE(34);
    const channels = wavBuffer.readUInt16LE(22);
    const dataSize = wavBuffer.length - 44;
    const durationSec = dataSize / (sampleRate * channels * (bitsPerSample / 8));
    return Math.ceil(durationSec * 1000);
  } catch {
    return 3000; // fallback 3s
  }
}

// ─── Unified TTS dispatcher ───────────────────────────────────────────────────

export async function generateTTS(
  videoId: string,
  sceneIndex: number,
  userId: string,
  text: string,
  language: string,
  voiceId?: string
): Promise<TTSResult> {
  if (language === "en" || language === "en-US") {
    return generateElevenLabsTTS(videoId, sceneIndex, userId, text, voiceId ?? DEFAULT_VOICE_ID);
  }
  return generateSarvamTTS(videoId, sceneIndex, userId, text, language);
}
