export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface SceneData {
  sceneIndex: number;
  narration: string;
  visualDescription: string;
  duration: number;
  imageUrl: string;
  audioUrl: string;
  durationMs: number;
  wordTimestamps?: WordTimestamp[];
}

export interface BaseCompositionProps {
  scenes: SceneData[];
  musicUrl?: string;
  musicDuckingKeyframes?: { time: number; volume: number }[];
}
