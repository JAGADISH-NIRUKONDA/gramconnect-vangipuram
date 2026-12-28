import express, { type Express } from "express";
import type { PrismaClient } from "@prisma/client";
import { wardRouter } from "./modules/wards/index.ts";

/**
 * Creates and configures the Express application instance without starting the HTTP server.
 */
export function createApp(db: PrismaClient): Express {
  const app = express();

  app.use(express.json());

  app.use("/api/wards", wardRouter(db));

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
