
import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth";

const router = Router();

const requestSchema = z.object({
  service_id: z.string().min(1).max(20),

  latitude: z.number().min(-90).max(90),

  longitude: z.number().min(-180).max(180),

  bookable_only: z.boolean().default(false)
});

const rankedSchema = z.array(
  z.object({
    worker_id: z.string(),

    distance_km: z.number().nonnegative(),

    match_score: z.number().min(0).max(100),

    cold_start: z.boolean()
  })
);

router.post("/", requireAuth, async (req, res) => {

  const parsed = requestSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid recommendation request"
    });
    return;
  }

  try {
    const supabase = res.locals.supabase;

    const {
      service_id,
      latitude,
      longitude,
      bookable_only
    } = parsed.data;

    let query = supabase
      .from("worker_profiles")
      .select(`
        id,
        full_name,
        service_id,
        locality,
        latitude,
        longitude,
        rating,
        experience_years,
        completed_jobs,
        completion_rate,
        cancellation_rate,
        response_time_minutes,
        hourly_rate,
        available,
        verified,
        is_demo
      `)
      .eq("service_id", service_id)
      .eq("verified", true)
      .eq("available", true);

    if (bookable_only) {
      query = query
        .eq("is_demo", false)
        .not("profile_id", "is", null);
    }

    const { data: workers, error } = await query
      .order("id")
      .limit(500);

    if (error) throw error;

    if (!workers || workers.length === 0) {
      res.json({
        success: true,
        count: 0,
        workers: []
      });
      return;
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL;

    if (!aiServiceUrl) {
      throw new Error("AI_SERVICE_URL is not configured");
    }

    const response = await fetch(
      new URL("/recommend", aiServiceUrl),
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        signal: AbortSignal.timeout(15000),

        body: JSON.stringify({
          customer_latitude: latitude,

          customer_longitude: longitude,

          workers: workers.map((worker: any) => ({
            id: worker.id,

            latitude: Number(worker.latitude),

            longitude: Number(worker.longitude),

            rating: Number(worker.rating),

            experience_years:
              Number(worker.experience_years),

            completed_jobs:
              Number(worker.completed_jobs),

            completion_rate:
              Number(worker.completion_rate),

            cancellation_rate:
              Number(worker.cancellation_rate),

            response_time_minutes:
              Number(worker.response_time_minutes),

            hourly_rate:
              Number(worker.hourly_rate)
          }))
        })
      }
    );

    if (!response.ok) {
      throw new Error(
        `AI service returned ${response.status}`
      );
    }

    const ranked = rankedSchema.parse(
      await response.json()
    );

    const workerMap = new Map<string, any>(
      workers.map((worker: any) => [
        worker.id,
        worker
      ])
    );

    const recommendations = ranked.flatMap(
      (item) => {
        const worker = workerMap.get(
          item.worker_id
        );

        if (!worker) return [];

        const {
          latitude: _latitude,
          longitude: _longitude,
          ...publicWorker
        } = worker;

        return [{
          ...publicWorker,

          match_score: item.match_score,

          distance_km: item.distance_km,

          cold_start: item.cold_start
        }];
      }
    );

    res.json({
      success: true,
      ranking: "machine_learning",
      count: recommendations.length,
      workers: recommendations
    });

  } catch (error) {
    console.error(
      "Recommendation error:",
      error
    );

    res.status(503).json({
      error: "AI recommendation service unavailable"
    });
  }
});

export default router;
