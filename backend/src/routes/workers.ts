
import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

const WORKER_FIELDS = `
  id,
  full_name,
  service_id,
  locality,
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
`;

router.get("/", requireAuth, async (req, res) => {
  try {
    const supabase = res.locals.supabase;

    const serviceId = req.query.service_id;
    const locality = req.query.locality;

    let query = supabase
      .from("worker_profiles")
      .select(WORKER_FIELDS)
      .eq("verified", true)
      .eq("available", true);

    if (typeof serviceId === "string") {
      query = query.eq("service_id", serviceId);
    }

    if (typeof locality === "string") {
      query = query.eq("locality", locality);
    }

    const { data, error } = await query
      .order("is_demo", { ascending: true })
      .order("rating", { ascending: false })
      .limit(500);

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      count: data.length,
      workers: data
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch workers"
    });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const { data, error } = await res.locals.supabase
      .from("worker_profiles")
      .select(WORKER_FIELDS)
      .eq("id", req.params.id)
      .eq("verified", true)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      res.status(404).json({
        error: "Worker not found"
      });
      return;
    }

    res.json({
      success: true,
      worker: data
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch worker"
    });
  }
});

export default router;
