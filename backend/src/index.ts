
import "dotenv/config";

import express from "express";
import cors from "cors";

import { supabaseAdmin } from "./config/supabase";

import serviceRoutes from "./routes/services";
import workerRoutes from "./routes/workers";
import authRoutes from "./routes/auth";
import recommendationRoutes from "./routes/recommendations";

const app = express();

const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:3000"
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "HELPLY Backend API",
    version: "1.0.0",
    status: "running"
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from("service_categories")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      backend: "running",
      database: "connected"
    });
  } catch (error) {
    console.error(error);

    res.status(503).json({
      success: false,
      backend: "running",
      database: "connection failed"
    });
  }
});

app.use("/api/services", serviceRoutes);
app.use("/api/workers", workerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/recommendations", recommendationRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: "Route not found"
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log("==================================");
  console.log("HELPLY BACKEND SERVER");
  console.log("==================================");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
});
