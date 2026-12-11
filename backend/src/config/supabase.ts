
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !publishableKey || !secretKey) {
  throw new Error("Missing Supabase environment variables");
}

const options = {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
};

// Privileged client: server-side operations only.
export const supabaseAdmin = createClient(
  url,
  secretKey,
  options
);

// Create an isolated client for each authenticated request.
export function createUserClient(token: string) {
  return createClient(url!, publishableKey!, {
    ...options,
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  });
}

export const supabaseAuth = createClient(
  url,
  publishableKey,
  options
);
