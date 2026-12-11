
"use client";

import {
  useEffect,
  useState,
  FormEvent,
  Suspense,
} from "react";

import { useRouter, useSearchParams } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import { apiFetch } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Worker } from "@/types";

function BookingForm() {
  const params = useSearchParams();
  const router = useRouter();

  const workerId = params.get("worker");

  const [worker, setWorker] = useState<Worker | null>(null);
  const [type, setType] = useState("instant");
  const [address, setAddress] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [duration, setDuration] = useState(1);
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!workerId) {
      setError("No worker selected");
      setLoading(false);
      return;
    }

    apiFetch<{ worker: Worker }>(
      `/workers/${encodeURIComponent(workerId)}`
    )
      .then((data) => setWorker(data.worker))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [workerId]);

  async function submit(e: FormEvent) {
    e.preventDefault();

    if (!worker || worker.is_demo) return;

    setBusy(true);
    setError("");

    try {
      const { error } = await supabase.rpc(
        "create_booking",
        {
          p_worker_id: worker.id,
          p_booking_type: type,
          p_address: address,
          p_scheduled_at:
            type === "scheduled"
              ? new Date(scheduledAt).toISOString()
              : null,
          p_duration: duration,
          p_notes: notes,
        }
      );

      if (error) throw error;

      router.push("/bookings");
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Booking failed"
      );
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full border rounded-lg p-3 mt-2";

  if (loading) {
    return <p className="p-10">Loading worker...</p>;
  }

  if (!worker || worker.is_demo) {
    return (
      <div className="max-w-xl mx-auto p-10">
        <h1 className="text-2xl font-bold">
          Booking unavailable
        </h1>

        <p className="mt-3 text-stone-500">
          {error ||
            "Synthetic worker profiles cannot accept bookings."}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold">
        Book a service
      </h1>

      <div className="bg-green-100 rounded-xl p-5 my-6">
        <h2 className="font-bold text-xl">
          {worker.full_name}
        </h2>

        <p>{worker.locality}</p>
        <p>₹{worker.hourly_rate}/hour</p>
      </div>

      <form
        onSubmit={submit}
        className="bg-white border rounded-xl p-6 space-y-5"
      >
        <label className="block">
          Booking type

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={inputClass}
          >
            <option value="instant">Instant booking</option>
            <option value="scheduled">Scheduled booking</option>
          </select>
        </label>

        {type === "scheduled" && (
          <label className="block">
            Preferred date and time

            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className={inputClass}
              required
            />
          </label>
        )}

        <label className="block">
          Service address

          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={inputClass}
            minLength={5}
            maxLength={500}
            required
          />
        </label>

        <label className="block">
          Duration (hours)

          <input
            type="number"
            min={1}
            max={24}
            value={duration}
            onChange={(e) =>
              setDuration(Number(e.target.value))
            }
            className={inputClass}
            required
          />
        </label>

        <label className="block">
          Additional instructions

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass}
            maxLength={1000}
          />
        </label>

        <div className="border-t pt-5 flex justify-between">
          <span>Estimated total</span>

          <strong className="text-2xl">
            ₹{worker.hourly_rate * duration}
          </strong>
        </div>

        {error && (
          <p className="text-red-600">{error}</p>
        )}

        <button
          disabled={busy}
          className="w-full bg-green-800 text-white py-3 rounded-lg"
        >
          {busy ? "Submitting..." : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <ProtectedRoute roles={["user"]}>
      <Suspense fallback={<p>Loading...</p>}>
        <BookingForm />
      </Suspense>
    </ProtectedRoute>
  );
}
