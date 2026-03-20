import "server-only";

import { createTRPCContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/root";
import { headers } from "next/headers";

const createCaller = appRouter.createCaller;

export const createServerCaller = async () => {
  const reqHeaders = await headers();
  return createCaller(
    await createTRPCContext({
      req: { headers: reqHeaders } as Parameters<typeof createTRPCContext>[0]["req"],
    })
  );
};
