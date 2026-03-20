import { createTRPCRouter } from "./trpc";
import { videosRouter } from "./routers/videos";
import { templatesRouter } from "./routers/templates";
import { aiRouter } from "./routers/ai";
import { billingRouter } from "./routers/billing";
import { assetsRouter } from "./routers/assets";

export const appRouter = createTRPCRouter({
  videos: videosRouter,
  templates: templatesRouter,
  ai: aiRouter,
  billing: billingRouter,
  assets: assetsRouter,
});

export type AppRouter = typeof appRouter;
