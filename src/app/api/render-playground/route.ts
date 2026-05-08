export const runtime = "nodejs";
export const maxDuration = 120; // 2-minute timeout for MP4 renders

import { NextRequest, NextResponse } from "next/server";
import path from "path";
import os from "os";
import fs from "fs/promises";

// Cache the webpack bundle across requests (reset on error)
let cachedBundleUrl: string | null = null;

async function getBundle(): Promise<string> {
  if (cachedBundleUrl) return cachedBundleUrl;
  const { bundle } = await import("@remotion/bundler");
  const entryPoint = path.resolve(process.cwd(), "remotion/index.tsx");
  cachedBundleUrl = await bundle({
    entryPoint,
    // Pass through the existing remotion.config.ts overrides
    webpackOverride: (config) => config,
  });
  return cachedBundleUrl;
}

export async function POST(req: NextRequest) {
  const {
    compositionId = "PlaygroundComposition",
    inputProps = {},
    format = "png",
    frame = 0,
  } = await req.json() as {
    compositionId?: string;
    inputProps?: Record<string, unknown>;
    format?: "png" | "gif" | "mp4";
    frame?: number;
  };

  try {
    const serveUrl = await getBundle();
    const { getCompositions } = await import("@remotion/renderer");

    const compositions = await getCompositions(serveUrl, { inputProps });
    const composition = compositions.find((c) => c.id === compositionId);

    if (!composition) {
      const available = compositions.map((c) => c.id).join(", ");
      return NextResponse.json(
        { error: `Composition "${compositionId}" not found. Available: ${available}` },
        { status: 404 }
      );
    }

    const ts = Date.now();

    // ── PNG still ─────────────────────────────────────────────────────────────
    if (format === "png") {
      const { renderStill } = await import("@remotion/renderer");
      const outputPath = path.join(os.tmpdir(), `remotion-still-${ts}.png`);

      await renderStill({
        composition,
        serveUrl,
        output: outputPath,
        inputProps,
        frame: Math.min(frame, composition.durationInFrames - 1),
        timeoutInMilliseconds: 30_000,
      });

      const buffer = await fs.readFile(outputPath);
      await fs.unlink(outputPath).catch(() => {});

      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": `attachment; filename="frame-${frame}.png"`,
        },
      });
    }

    // ── GIF / MP4 ─────────────────────────────────────────────────────────────
    const { renderMedia } = await import("@remotion/renderer");
    const ext = format === "gif" ? "gif" : "mp4";
    const codec = format === "gif" ? "gif" : "h264";
    const outputPath = path.join(os.tmpdir(), `remotion-video-${ts}.${ext}`);

    await renderMedia({
      composition,
      serveUrl,
      codec,
      outputLocation: outputPath,
      inputProps,
      logLevel: "error",
      timeoutInMilliseconds: 60_000,
    });

    const buffer = await fs.readFile(outputPath);
    await fs.unlink(outputPath).catch(() => {});

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": format === "gif" ? "image/gif" : "video/mp4",
        "Content-Disposition": `attachment; filename="video.${ext}"`,
      },
    });
  } catch (err) {
    cachedBundleUrl = null; // Reset bundle cache on error so next request retries
    const message = err instanceof Error ? err.message : String(err);
    console.error("[render-playground]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
