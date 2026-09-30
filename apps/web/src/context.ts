import type { Context as ApiContext } from "@tiebreak-app/api/context";
import type { NextRequest } from "next/server";
import { auth, getDb } from "./services";

export async function createContext(req: NextRequest): Promise<ApiContext> {
  const db = await getDb();
  const session = await auth.api.getSession({
    headers: req.headers,
  });
  return {
    db,
    auth: null,
    origin: req.nextUrl.origin,
    session,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
