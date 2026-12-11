
import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/me", requireAuth, async (_req, res) => {
  try {
    const user = res.locals.user;
    const supabase = res.locals.supabase;

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        ...data
      }
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch user profile"
    });
  }
});

export default router;
