
import { Router } from "express";
import { supabaseAuth } from "../config/supabase";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const { data, error } = await supabaseAuth
      .from("service_categories")
      .select("*")
      .order("id");

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      count: data.length,
      services: data
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch services"
    });
  }
});

export default router;
