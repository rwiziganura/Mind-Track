import dotenv from "dotenv";
import path from "node:path";
import app from "./app";
import { getDb, pingDb } from "./db";
import { logger } from "./lib/logger";

// Load backend/.env explicitly (more reliable than implicit cwd loading)
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const rawPort = process.env["PORT"];
const port =
  rawPort && Number.isFinite(Number(rawPort)) && Number(rawPort) > 0
    ? Number(rawPort)
    : 3001;

logger.info(
  {
    cwd: process.cwd(),
    port,
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
  },
  "Boot config",
);

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Ping TiDB to confirm connection
  getDb();
  const connected = await pingDb();
  if (connected) {
    logger.info("TiDB connected successfully ✓");
  } else {
    logger.error("TiDB connection failed ✗");
  }
});
