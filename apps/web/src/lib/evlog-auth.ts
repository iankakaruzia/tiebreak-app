import {
  type BetterAuthInstance,
  createAuthMiddleware,
} from "evlog/better-auth";

import { useLogger } from "@/lib/evlog";

import { auth } from "../services";

const identifyUser = createAuthMiddleware(auth as BetterAuthInstance, {
  exclude: ["/api/auth/**"],
  maskEmail: true,
});

export async function identifyEvlogUser(request: Request) {
  await identifyUser(
    // biome-ignore lint/correctness/useHookAtTopLevel: It is a hook
    useLogger(),
    request.headers,
    new URL(request.url).pathname,
  );
}
