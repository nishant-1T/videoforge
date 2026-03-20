import { startPipelineWorker } from "./pipelineOrchestrator";

console.log("🚀 Starting VideoForge AI workers...");

const pipelineWorker = startPipelineWorker();

pipelineWorker.on("ready", () => {
  console.log("✅ Pipeline worker ready and listening for jobs");
});

pipelineWorker.on("error", (err) => {
  console.error("❌ Pipeline worker error:", err);
});

// Graceful shutdown
async function shutdown(signal: string) {
  console.log(`\n${signal} received. Shutting down workers gracefully...`);
  await pipelineWorker.close();
  console.log("✅ All workers shut down cleanly");
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));
