import type { Context as ApiContext } from "@tiebreak-app/api/context";
import type { NextRequest } from "next/server";
import { env } from "./env.server";
import { auth, getDb } from "./services";
import { resolveShareOrigin } from "./share-origin";

export async function createContext(req: NextRequest): Promise<ApiContext> {
  const db = await getDb();
  const session = await auth.api.getSession({
    headers: req.headers,
  });
  return {
    db,
    auth: null,
    origin: resolveShareOrigin(req.nextUrl.origin, env.BETTER_AUTH_URL),
    session,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
