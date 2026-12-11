
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Booking } from "@/types";

interface BookingRow extends Booking {
  notes: string | null;
  worker_profiles: {
    full_name: string;
  } | null;
  service_categories: {
    name: string;
  } | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  accepted: "bg-blue-100 text-blue-800",
  rejected: "bg-red-100 text-red-800",
  in_progress: "bg-purple-100 text-purple-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-stone-100 text-stone-600",
};

export default function BookingList({
  mode,
  ownerId,
}: {
  mode: "user" | "worker";
  ownerId: string;
}) {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      const column =
        mode === "user" ? "user_id" : "worker_id";

      const { data, error } = await supabase
        .from("bookings")
        .select(`
          *,
          worker_profiles!bookings_worker_id_fkey(full_name),
          service_categories(name)
        `)
        .eq(column, ownerId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setBookings(data as unknown as BookingRow[]);
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Unable to load bookings"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [mode, ownerId]);

  async function changeStatus(id: string, status: string) {
    setBusy(true);
    setError("");

    try {
      const { error } = await supabase.rpc(
        "change_booking_status",
        {
          p_booking_id: id,
          p_status: status,
        }
      );

      if (error) throw error;

      await load();
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Unable to update booking"
      );
    } finally {
      setBusy(false);
    }
  }

  function action(
    id: string,
    status: string,
    label: string,
    secondary = false
  ) {
    return (
      <button
        disabled={busy}
        onClick={() => changeStatus(id, status)}
        className={`px-4 py-2 rounded-lg ${
          secondary
            ? "border text-red-600"
            : "bg-green-800 text-white"
        }`}
      >
        {label}
      </button>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">
          {mode === "user" ? "My bookings" : "Service requests"}
        </h2>

        <button
          disabled={loading || busy}
          onClick={load}
          className="border rounded-lg px-4 py-2"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      {loading ? (
        <p>Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-stone-500">
          No bookings yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="bg-white border rounded-xl p-6"
            >
              <div className="flex justify-between gap-3">
                <h3 className="font-bold text-xl">
                  {booking.service_categories?.name ||
                    booking.service_id}
                </h3>

                <span
                  className={`text-xs px-3 py-2 rounded-full ${
                    statusColors[booking.status] || ""
                  }`}
                >
                  {booking.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm text-stone-600">
                {mode === "user" && (
                  <p>
                    Worker: {booking.worker_profiles?.full_name ||
                      "Assigned worker"}
                  </p>
                )}

                <p>Address: {booking.service_address}</p>
                <p>Type: {booking.booking_type}</p>
                <p>Duration: {booking.duration_hours} hours</p>

                {booking.scheduled_at && (
                  <p>
                    Scheduled:{" "}
                    {new Date(
                      booking.scheduled_at
                    ).toLocaleString()}
                  </p>
                )}

                {booking.notes && (
                  <p>Instructions: {booking.notes}</p>
                )}

                <p>
                  Booking ID: {booking.id.slice(0, 8)}
                </p>
              </div>

              <div className="border-t mt-5 pt-5">
                <p className="text-xl font-bold">
                  ₹{booking.quoted_amount}
                </p>

                <div className="flex flex-wrap gap-3 mt-4">
                  {mode === "user" &&
                    ["pending", "accepted"].includes(
                      booking.status
                    ) &&
                    action(
                      booking.id,
                      "cancelled",
                      "Cancel booking",
                      true
                    )}

                  {mode === "worker" &&
                    booking.status === "pending" && (
                      <>
                        {action(
                          booking.id,
                          "accepted",
                          "Accept"
                        )}

                        {action(
                          booking.id,
                          "rejected",
                          "Reject",
                          true
                        )}
                      </>
                    )}

                  {mode === "worker" &&
                    booking.status === "accepted" &&
                    action(
                      booking.id,
                      "in_progress",
                      "Start service"
                    )}

                  {mode === "worker" &&
                    booking.status === "in_progress" &&
                    action(
                      booking.id,
                      "completed",
                      "Complete service"
                    )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
