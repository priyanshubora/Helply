
"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";

import {
  Users,
  Briefcase,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";

interface Application {
  id: string;
  full_name: string;
  service_id: string;
  locality: string;
  experience_years: number;
  hourly_rate: number;
}

function AdminContent() {
  const [applications, setApplications] =
    useState<Application[]>([]);

  const [stats, setStats] = useState({
    users: 0,
    workers: 0,
    bookings: 0,
    verified: 0,
  });

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        supabase.from("profiles")
          .select("*", { count: "exact", head: true }),

        supabase.from("worker_profiles")
          .select("*", { count: "exact", head: true }),

        supabase.from("bookings")
          .select("*", { count: "exact", head: true }),

        supabase.from("worker_profiles")
          .select("*", { count: "exact", head: true })
          .eq("verified", true),

        supabase.from("worker_profiles")
          .select(`
            id, full_name, service_id,
            locality, experience_years, hourly_rate
          `)
          .eq("application_status", "pending")
          .eq("is_demo", false),
      ]);

      for (const result of results) {
        if (result.error) throw result.error;
      }

      setStats({
        users: results[0].count || 0,
        workers: results[1].count || 0,
        bookings: results[2].count || 0,
        verified: results[3].count || 0,
      });

      setApplications(
        (results[4].data || []) as Application[]
      );
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function review(id: string, approve: boolean) {
    setBusy(true);
    setError("");

    try {
      const { error } = await supabase.rpc(
        "review_worker",
        {
          p_worker_id: id,
          p_approve: approve,
        }
      );

      if (error) throw error;

      await loadDashboard();
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Review failed"
      );
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    { label: "Accounts", value: stats.users, icon: Users },
    { label: "Worker profiles", value: stats.workers, icon: Briefcase },
    { label: "Bookings", value: stats.bookings, icon: ClipboardList },
    { label: "Approved profiles", value: stats.verified, icon: ShieldCheck },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <p className="text-green-800 text-sm font-semibold">
        HELPLY ADMINISTRATION
      </p>

      <h1 className="text-4xl font-bold mt-3 mb-8">
        Admin dashboard
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white border rounded-xl p-6"
          >
            <card.icon className="text-green-800 mb-4" />

            <p className="text-sm text-stone-500">
              {card.label}
            </p>

            <p className="text-3xl font-bold mt-2">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <p className="text-sm text-stone-500 mb-8">
        Worker statistics include synthetic demonstration profiles.
      </p>

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">
          Pending worker applications
        </h2>

        <button
          onClick={loadDashboard}
          disabled={loading || busy}
          className="border rounded-lg px-4 py-2"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      {loading ? (
        <p>Loading dashboard...</p>
      ) : applications.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-stone-500">
          No pending applications.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {applications.map((worker) => (
            <article
              key={worker.id}
              className="bg-white border rounded-xl p-6"
            >
              <h3 className="text-xl font-bold">
                {worker.full_name}
              </h3>

              <div className="text-stone-600 space-y-2 mt-4">
                <p>Service: {worker.service_id}</p>
                <p>Location: {worker.locality}</p>
                <p>Experience: {worker.experience_years} years</p>
                <p>Hourly rate: ₹{worker.hourly_rate}</p>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  disabled={busy}
                  onClick={() => review(worker.id, true)}
                  className="bg-green-800 text-white px-5 py-3 rounded-lg"
                >
                  Approve
                </button>

                <button
                  disabled={busy}
                  onClick={() => review(worker.id, false)}
                  className="border border-red-300 text-red-600 px-5 py-3 rounded-lg"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <AdminContent />
    </ProtectedRoute>
  );
}
