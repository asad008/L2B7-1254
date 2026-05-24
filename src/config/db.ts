import { Pool } from "pg";
import { envVars } from "./env";

export const pool = new Pool({
  connectionString: envVars.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});
