
"use client";

import { useEffect, useState, FormEvent } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { LOCATIONS, Locality } from "@/lib/locations";
import type { Service } from "@/types";

function ApplicationForm() {
  const { user } = useAuth();

  const [services, setServices] = useState<Service[]>([]);
  const [service, setService] = useState("");
  const [locality, setLocality] =
    useState<Locality>("Clement Town");

  const [experience, setExperience] = useState(1);
  const [rate, setRate] = useState(300);

  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data, error } = await supabase
          .from("service_categories")
          .select("*")
          .order("id");

        if (error) throw error;

        setServices(data);
        setService(data[0]?.id || "");

        const result = await supabase
          .from("worker_profiles")
          .select("application_status")
          .eq("profile_id", user!.id)
          .maybeSingle();

        if (result.error) throw result.error;

        if (result.data) {
          setStatus(result.data.application_status);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load application"
        );
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [user]);

  async function submit(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");

    const [latitude, longitude] = LOCATIONS[locality];

    try {
      const { error } = await supabase.rpc(
        "apply_as_worker",
        {
          p_service_id: service,
          p_locality: locality,
          p_latitude: latitude,
          p_longitude: longitude,
          p_experience: experience,
          p_hourly_rate: rate,
        }
      );

      if (error) throw error;

      setStatus("pending");
    } catch (err) {
      setError(
        (err as { message?: string }).message ||
        "Application failed"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border rounded-lg p-3 mt-2 bg-white";

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold">
        Become a Helply professional
      </h1>

      <p className="text-stone-500 mt-3 mb-8">
        Submit your service details for administrator review.
      </p>

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      {loading && <p>Loading...</p>}

      {status ? (
        <div className="border rounded-xl p-6 bg-white">
          <p>Application status</p>

          <h2 className="text-2xl font-bold capitalize mt-2">
            {status}
          </h2>

          <p className="text-stone-500 mt-3">
            {status === "pending"
              ? "Your application is awaiting admin review."
              : status === "approved"
              ? "Log out and log back in to access your worker dashboard."
              : "Your application was rejected. Contact the administrator."}
          </p>
        </div>
      ) : !loading && (
        <form
          onSubmit={submit}
          className="bg-white border rounded-xl p-6 space-y-5"
        >
          <label className="block">
            Service category

            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              className={inputClass}
              required
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            Locality

            <select
              value={locality}
              onChange={(e) =>
                setLocality(e.target.value as Locality)
              }
              className={inputClass}
            >
              {Object.keys(LOCATIONS).map((place) => (
                <option key={place}>{place}</option>
              ))}
            </select>
          </label>

          <label className="block">
            Years of experience

            <input
              type="number"
              min={0}
              max={60}
              value={experience}
              onChange={(e) =>
                setExperience(Number(e.target.value))
              }
              className={inputClass}
              required
            />
          </label>

          <label className="block">
            Hourly rate (₹)

            <input
              type="number"
              min={50}
              max={5000}
              value={rate}
              onChange={(e) =>
                setRate(Number(e.target.value))
              }
              className={inputClass}
              required
            />
          </label>

          <button
            disabled={loading || !service}
            className="w-full bg-green-800 text-white rounded-lg py-3"
          >
            Submit application
          </button>
        </form>
      )}
    </div>
  );
}

export default function WorkerApplyPage() {
  return (
    <ProtectedRoute roles={["user"]}>
      <ApplicationForm />
    </ProtectedRoute>
  );
}
