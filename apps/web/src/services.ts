import { createAuth as createConfiguredAuth } from "@tiebreak-app/auth";
import { type Database, createDb } from "@tiebreak-app/db";

import { env } from "./env.server";

const db = createDb(env);

export function getDb(): Database {
  return db;
}
export const auth = createConfiguredAuth(env, db);
