import type { createAuth } from "@tiebreak-app/auth";
import type { Database } from "@tiebreak-app/db";

export type Context = {
  auth: null;
  origin: string;
  session: Awaited<
    ReturnType<ReturnType<typeof createAuth>["api"]["getSession"]>
  >;
  db: Database;
};
