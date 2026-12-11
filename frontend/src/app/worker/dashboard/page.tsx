
"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import BookingList from "@/components/BookingList";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import type { Worker } from "@/types";

function WorkerContent() {
  const { user, profile } = useAuth();

  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const { data, error } = await supabase
          .from("worker_profiles")
          .select("*")
          .eq("profile_id", user!.id)
          .single();

        if (error) throw error;

        setWorker(data as Worker);
      } catch (err) {
        setError(
          (err as { message?: string }).message ||
          "Unable to load worker profile"
        );
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [user]);

  async function toggleAvailability() {
    if (!worker) return;

    setBusy(true);
    setError("");

    const available = !worker.available;

    try {
      const { error } = await supabase
        .from("worker_profiles")
        .update({ available })
        .eq("id", worker.id);

      if (error) throw error;

      setWorker({ ...worker, available });
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Unable to update availability"
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="p-10">Loading dashboard...</p>;
  }

  if (!worker) {
    return (
      <p className="p-10 text-red-600">
        {error || "Worker profile not found"}
      </p>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="bg-green-800 text-white rounded-2xl p-8 mb-8">
        <p className="text-green-200 text-sm">
          PROFESSIONAL DASHBOARD
        </p>

        <h1 className="text-4xl font-bold mt-3">
          Welcome, {profile?.full_name}
        </h1>

        <p className="mt-3 text-green-100">
          Manage your availability and service requests.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <div className="bg-white border rounded-xl p-6">
          <p className="text-stone-500">Hourly rate</p>

          <p className="text-3xl font-bold mt-2">
            ₹{worker.hourly_rate}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-6">
          <p className="text-stone-500">Rating</p>

          <p className="text-3xl font-bold mt-2">
            {worker.rating || "New"}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-6">
          <p className="text-stone-500">Approval status</p>

          <p className="font-bold mt-3 text-green-800">
            {worker.verified ? "Approved" : "Pending"}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-6">
          <p className="text-stone-500">Availability</p>

          <button
            disabled={busy || !worker.verified}
            onClick={toggleAvailability}
            className={`mt-3 px-4 py-2 rounded-lg text-white ${
              worker.available
                ? "bg-green-700"
                : "bg-stone-500"
            }`}
          >
            {worker.available ? "Available" : "Unavailable"}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      <BookingList
        mode="worker"
        ownerId={worker.id}
      />
    </div>
  );
}

export default function WorkerDashboard() {
  return (
    <ProtectedRoute roles={["worker"]}>
      <WorkerContent />
    </ProtectedRoute>
  );
}
