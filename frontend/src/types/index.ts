
export type UserRole = "user" | "worker" | "admin";

export interface Profile {
  id: string;
  email?: string;
  full_name: string;
  role: UserRole;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  base_price: number;
}

export interface Worker {
  id: string;
  full_name: string;
  service_id: string;
  locality: string;
  rating: number;
  experience_years: number;
  completed_jobs: number;
  completion_rate: number;
  cancellation_rate: number;
  response_time_minutes: number;
  hourly_rate: number;
  available: boolean;
  verified: boolean;
  is_demo: boolean;
  match_score?: number;
  distance_km?: number;
  cold_start?: boolean;
}

export interface Booking {
  id: string;
  user_id: string;
  worker_id: string;
  service_id: string;
  booking_type: "instant" | "scheduled";
  status:
    | "pending"
    | "accepted"
    | "rejected"
    | "in_progress"
    | "completed"
    | "cancelled";
  service_address: string;
  scheduled_at: string | null;
  duration_hours: number;
  quoted_amount: number;
  created_at: string;
}
