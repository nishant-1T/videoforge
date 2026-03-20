import "server-only";
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const LAMBDA_FUNCTION_NAME = process.env.REMOTION_LAMBDA_FUNCTION_NAME!;
const S3_BUCKET = process.env.REMOTION_LAMBDA_S3_BUCKET!;
const SERVE_URL = process.env.REMOTION_SERVE_URL!;
const AWS_REGION = process.env.AWS_REGION ?? "us-east-1";

export interface RenderTriggerInput {
  videoId: string;
  userId: string;
  compositionCode: string;
  compositionName: string;
  inputProps: Record<string, unknown>;
  aspectRatio: "9:16" | "1:1" | "16:9";
  durationInFrames: number;
}

export interface RenderResult {
  videoUrl: string;
  thumbnailUrl: string;
  storageKey: string;
  fileSizeBytes: number;
  renderId: string;
}

const ASPECT_RATIO_MAP: Record<string, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "1:1":  { width: 1080, height: 1080 },
  "16:9": { width: 1920, height: 1080 },
};

async function uploadCompositionCode(
  videoId: string,
  code: string
): Promise<string> {
  const key = `compositions/${videoId}/composition.js`;
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: code,
      ContentType: "application/javascript",
    })
  );
  return key;
}

async function invokeRenderLambda(payload: Record<string, unknown>): Promise<{
  renderId: string;
  bucketName: string;
}> {
  const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
  const lambda = new LambdaClient({ region: AWS_REGION });

  const response = await lambda.send(
    new InvokeCommand({
      FunctionName: LAMBDA_FUNCTION_NAME,
      Payload: JSON.stringify(payload),
    })
  );

  const body = JSON.parse(
    Buffer.from(response.Payload!).toString("utf-8")
  ) as { renderId?: string; bucketName?: string; error?: string };

  if (body.error) {
    throw new Error(`Lambda render error: ${body.error}`);
  }

  return {
    renderId: body.renderId!,
    bucketName: body.bucketName!,
  };
}

async function pollRenderProgress(
  renderId: string,
  bucketName: string,
  timeoutMs = 600_000
): Promise<{ outputFile: string; fileSizeBytes: number }> {
  const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
  const lambda = new LambdaClient({ region: AWS_REGION });

  const startTime = Date.now();
  const pollIntervalMs = 5_000;

  while (Date.now() - startTime < timeoutMs) {
    const response = await lambda.send(
      new InvokeCommand({
        FunctionName: LAMBDA_FUNCTION_NAME,
        Payload: JSON.stringify({
          type: "progress",
          renderId,
          bucketName,
        }),
      })
    );

    const result = JSON.parse(
      Buffer.from(response.Payload!).toString("utf-8")
    ) as {
      type?: string;
      done?: boolean;
      outputFile?: string;
      overallProgress?: number;
      errors?: string[];
      fileSizeBytes?: number;
    };

    if (result.errors && result.errors.length > 0) {
      throw new Error(`Render failed: ${result.errors.join(", ")}`);
    }

    if (result.done && result.outputFile) {
      return {
        outputFile: result.outputFile,
        fileSizeBytes: result.fileSizeBytes ?? 0,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  throw new Error(`Render timed out after ${timeoutMs / 1000}s`);
}

async function generateThumbnail(
  videoId: string,
  renderId: string,
  bucketName: string
): Promise<string> {
  const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
  const lambda = new LambdaClient({ region: AWS_REGION });

  try {
    const response = await lambda.send(
      new InvokeCommand({
        FunctionName: LAMBDA_FUNCTION_NAME,
        Payload: JSON.stringify({
          type: "still",
          renderId,
          bucketName,
          frame: 0,
          compositionName: `VideoComp_${videoId.replace(/-/g, "")}`,
        }),
      })
    );

    const result = JSON.parse(
      Buffer.from(response.Payload!).toString("utf-8")
    ) as { outputFile?: string };

    return result.outputFile ?? "";
  } catch {
    return "";
  }
}

function s3KeyToPublicUrl(key: string, bucket: string): string {
  const r2PublicUrl = process.env.R2_PUBLIC_URL;
  if (r2PublicUrl) {
    return `${r2PublicUrl}/${key}`;
  }
  return `https://${bucket}.s3.${AWS_REGION}.amazonaws.com/${key}`;
}

export async function triggerRemotionRender(
  input: RenderTriggerInput
): Promise<RenderResult> {
  const { videoId, compositionCode, compositionName, inputProps, aspectRatio, durationInFrames } =
    input;

  const dimensions = ASPECT_RATIO_MAP[aspectRatio] ?? { width: 1080, height: 1920 };

  // Upload composition code to S3 so Lambda can fetch it
  await uploadCompositionCode(videoId, compositionCode);

  // Invoke Remotion Lambda render
  const { renderId, bucketName } = await invokeRenderLambda({
    type: "start",
    serveUrl: SERVE_URL,
    composition: compositionName,
    inputProps,
    codec: "h264",
    imageFormat: "jpeg",
    maxRetries: 1,
    framesPerLambda: 20,
    privacy: "public",
    outName: `${videoId}.mp4`,
    width: dimensions.width,
    height: dimensions.height,
    fps: 30,
    durationInFrames,
    downloadBehavior: { type: "play-in-browser" },
    chromiumOptions: {},
    everyNthFrame: 1,
    concurrencyPerLambda: 1,
    forceBucketName: S3_BUCKET,
    logLevel: "error",
  });

  // Poll until complete
  const { outputFile, fileSizeBytes } = await pollRenderProgress(renderId, bucketName);

  // Generate thumbnail (frame 0)
  const thumbnailKey = await generateThumbnail(videoId, renderId, bucketName);

  const videoKey = `renders/${videoId}/${videoId}.mp4`;
  const thumbKey = thumbnailKey || `renders/${videoId}/thumbnail.jpg`;

  return {
    videoUrl: s3KeyToPublicUrl(outputFile || videoKey, bucketName),
    thumbnailUrl: s3KeyToPublicUrl(thumbKey, bucketName),
    storageKey: videoKey,
    fileSizeBytes,
    renderId,
  };
}

export async function getRenderProgress(
  renderId: string,
  bucketName: string
): Promise<{ progress: number; done: boolean; errors: string[] }> {
  const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
  const lambda = new LambdaClient({ region: AWS_REGION });

  const response = await lambda.send(
    new InvokeCommand({
      FunctionName: LAMBDA_FUNCTION_NAME,
      Payload: JSON.stringify({
        type: "progress",
        renderId,
        bucketName,
      }),
    })
  );

  const result = JSON.parse(
    Buffer.from(response.Payload!).toString("utf-8")
  ) as {
    done?: boolean;
    overallProgress?: number;
    errors?: string[];
  };

  return {
    progress: result.overallProgress ?? 0,
    done: result.done ?? false,
    errors: result.errors ?? [],
  };
}
