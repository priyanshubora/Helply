
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  Sparkles,
  CookingPot,
  Wrench,
  Zap,
  Baby,
  MapPin,
  Star,
  Search,
  UserRound,
  LoaderCircle,
} from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";

import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

import type { Service, Worker } from "@/types";

const serviceIcons = {
  S001: Sparkles,
  S002: CookingPot,
  S003: Wrench,
  S004: Zap,
  S005: Baby,
};

const localities = [
  "Clement Town",
  "Prem Nagar",
  "Rajpur Road",
  "Patel Nagar",
  "Dalanwala",
  "Raipur",
  "ISBT",
  "Ballupur",
  "Race Course",
  "Vasant Vihar",
];

function DashboardContent() {
  const { profile } = useAuth();

  const [services, setServices] =
    useState<Service[]>([]);

  const [workers, setWorkers] =
    useState<Worker[]>([]);

  const [serviceId, setServiceId] = useState("");
  const [locality, setLocality] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch<{ services: Service[] }>("/services")
      .then((data) => {
        if (active) setServices(data.services);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchWorkers() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (serviceId) {
          params.set("service_id", serviceId);
        }

        if (locality) {
          params.set("locality", locality);
        }

        const data = await apiFetch<{
          workers: Worker[];
        }>(`/workers?${params.toString()}`);

        if (active) {
          setWorkers(data.workers);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch workers"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchWorkers();

    return () => {
      active = false;
    };
  }, [serviceId, locality]);

  const filteredWorkers = workers.filter((worker) =>
    worker.full_name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">

      <section className="bg-green-800 text-white rounded-2xl p-8 md:p-12 mb-10">
        <p className="text-green-200 text-sm mb-3">
          YOUR HELPLY DASHBOARD
        </p>

        <h1 className="text-4xl font-bold">
          Hello, {profile?.full_name || "there"}.
        </h1>

        <p className="text-green-100 mt-3">
          What do you need help with today?
        </p>
      </section>

      <div className="flex flex-wrap gap-4 mb-10">
        <Link
          href="/bookings"
          className="bg-green-800 text-white px-5 py-3 rounded-lg"
        >
          My bookings
        </Link>

        <Link
          href="/worker/apply"
          className="border border-green-800 text-green-800 px-5 py-3 rounded-lg"
        >
          Become a professional
        </Link>

        <Link
          href="/recommendations"
          className="bg-green-800 text-white px-5 py-3 rounded-lg"
        >
          AI Recommendations
        </Link>
      </div>

      <h2 className="text-2xl font-bold mb-5">
        Browse services
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">

        {services.map((service) => {
          const Icon =
            serviceIcons[
              service.id as keyof typeof serviceIcons
            ] || Wrench;

          const selected = serviceId === service.id;

          return (
            <button
              key={service.id}
              onClick={() =>
                setServiceId(selected ? "" : service.id)
              }
              className={`p-6 rounded-xl border text-left transition ${
                selected
                  ? "border-green-800 bg-green-100"
                  : "border-stone-200 bg-white hover:border-green-700"
              }`}
            >
              <Icon
                className="text-green-800 mb-4"
                size={28}
              />

              <h3 className="font-semibold">
                {service.name}
              </h3>

              <p className="text-sm text-stone-500 mt-1">
                From ₹{service.base_price}/hr
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            Available professionals
          </h2>

          <p className="text-sm text-stone-500 mt-1">
            Demo profiles · Currently sorted by rating
          </p>
        </div>

        <button
          onClick={() => {
            setServiceId("");
            setLocality("");
            setSearch("");
          }}
          className="text-sm text-green-800"
        >
          Clear filters
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <div className="flex items-center gap-3 bg-white border border-stone-200 rounded-lg px-4">

          <Search size={18} className="text-stone-400" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search worker name..."
            className="w-full py-3 outline-none"
          />
        </div>

        <select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="bg-white border border-stone-200 rounded-lg px-4 py-3"
        >
          <option value="">All localities</option>

          {localities.map((place) => (
            <option key={place} value={place}>
              {place}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="text-red-600 bg-red-50 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <LoaderCircle className="animate-spin text-green-800" />
        </div>
      ) : (
        <>
          <p className="text-sm text-stone-500 mb-5">
            {filteredWorkers.length} professionals displayed
          </p>

          {filteredWorkers.length === 0 && (
            <div className="py-12 text-center text-stone-500">
              No workers found. Try another filter.
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {filteredWorkers.map((worker) => (
              <article
                key={worker.id}
                className="bg-white border border-stone-200 rounded-xl p-6"
              >
                <div className="flex gap-4 items-center">
                  <div className="bg-green-100 w-14 h-14 rounded-full flex items-center justify-center">
                    <UserRound className="text-green-800" />
                  </div>

                  <div>
                    <h3 className="font-bold">
                      {worker.full_name}
                    </h3>

                    <p className="text-sm text-stone-500">
                      {services.find(
                        (s) => s.id === worker.service_id
                      )?.name || worker.service_id}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-stone-500 mt-5">
                  <MapPin size={16} />
                  {worker.locality}
                </div>

                <div className="flex items-center gap-2 mt-3 text-sm">
                  <Star
                    size={16}
                    className="text-amber-500 fill-amber-500"
                  />

                  {worker.rating}

                  <span className="text-stone-400">
                    · {worker.experience_years} years experience
                  </span>
                </div>

                <div className="border-t border-stone-100 mt-5 pt-5 flex justify-between items-center">
                  <div>
                    <span className="text-xl font-bold">
                      ₹{worker.hourly_rate}
                    </span>

                    <span className="text-sm text-stone-500">
                      /hr
                    </span>
                  </div>

                  {worker.is_demo ? (
                    <span className="text-xs bg-stone-100 px-3 py-1 rounded-full">
                      Demo profile
                    </span>
                  ) : (
                    <Link
                      href={`/bookings/new?worker=${worker.id}`}
                      className="bg-green-800 text-white px-4 py-2 rounded-lg text-sm"
                    >
                      Book now
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute roles={["user"]}>
      <DashboardContent />
    </ProtectedRoute>
  );
}
