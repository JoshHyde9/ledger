import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");

// Reuse one connection pool across hot reloads in development
const g = globalThis as unknown as { __sql?: ReturnType<typeof postgres> };
const client = g.__sql ?? postgres(process.env.DATABASE_URL);
if (process.env.NODE_ENV !== "production") g.__sql = client;

export const db = drizzle(client, { schema });
