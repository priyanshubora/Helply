
import { Request, Response, NextFunction } from "express";
import {
  supabaseAuth,
  createUserClient
} from "../config/supabase";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      res.status(401).json({
        error: "Authentication required"
      });
      return;
    }

    const token = header.slice(7);

    const { data, error } =
      await supabaseAuth.auth.getUser(token);

    if (error || !data.user) {
      res.status(401).json({
        error: "Invalid or expired access token"
      });
      return;
    }

    res.locals.user = data.user;
    res.locals.supabase = createUserClient(token);

    next();
  } catch {
    res.status(500).json({
      error: "Authentication service unavailable"
    });
  }
}
