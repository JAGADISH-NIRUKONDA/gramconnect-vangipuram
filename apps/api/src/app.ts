import express, { type Express } from "express";
import type { PrismaClient } from "@prisma/client";
import { requestLogger } from "./middleware/request-logger.middleware.ts";
import { wardRouter } from "./modules/wards/index.ts";

/**
 * Creates and configures the Express application instance without starting the HTTP server.
 */
export function createApp(db: PrismaClient): Express {
  const app = express();

  app.use(requestLogger);
  app.use(express.json());

  app.use("/api/wards", wardRouter(db));

  app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "GramConnect API is running",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/health", async (_req, res) => {
    try {
      await db.$queryRaw`SELECT 1`;
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });

  return app;
}
