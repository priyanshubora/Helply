
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  BrainCircuit,
  MapPin,
  Star,
  Briefcase,
  LoaderCircle,
  Sparkles,
  UserRound,
} from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";

import { apiFetch } from "@/lib/api";

import {
  LOCATIONS,
  Locality,
} from "@/lib/locations";

import type { Service, Worker } from "@/types";


function RecommendationContent() {

  const [services, setServices] =
    useState<Service[]>([]);

  const [workers, setWorkers] =
    useState<Worker[]>([]);

  const [service, setService] = useState("");

  const [locality, setLocality] =
    useState<Locality>("Clement Town");

  const [bookableOnly, setBookableOnly] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [searched, setSearched] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {

    apiFetch<{ services: Service[] }>("/services")
      .then((data) => {
        setServices(data.services);
        setService(data.services[0]?.id || "");
      })
      .catch((err) => setError(err.message));

  }, []);


  async function findWorkers() {

    setLoading(true);
    setError("");
    setWorkers([]);
    setSearched(false);

    try {

      const [latitude, longitude] =
        LOCATIONS[locality];

      const result = await apiFetch<{
        workers: Worker[];
      }>("/recommendations", {

        method: "POST",

        body: JSON.stringify({
          service_id: service,
          latitude,
          longitude,
          bookable_only: bookableOnly
        })

      });

      setWorkers(result.workers);
      setSearched(true);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Recommendation failed"
      );

    } finally {

      setLoading(false);

    }
  }


  return (

    <div className="max-w-7xl mx-auto px-6 py-12">

      <section className="bg-green-800 text-white rounded-2xl p-8 md:p-12 mb-8">

        <div className="flex items-center gap-3 mb-5">

          <BrainCircuit size={30} />

          <span className="text-green-200 text-sm">
            HELPLY INTELLIGENCE
          </span>

        </div>

        <h1 className="text-4xl font-bold">
          Find your best match.
        </h1>

        <p className="text-green-100 mt-4 max-w-xl">
          Discover professionals ranked by our
          trained machine learning model using
          distance, experience, reliability,
          ratings and other performance indicators.
        </p>

      </section>


      <div className="bg-white border rounded-xl p-6 mb-10">

        <div className="grid md:grid-cols-3 gap-5">

          <label className="block">

            <span className="text-sm font-medium">
              Service category
            </span>

            <select
              disabled={loading}
              value={service}
              onChange={(e) =>
                setService(e.target.value)
              }
              className="w-full border rounded-lg p-3 mt-2"
            >

              {services.map((item) => (

                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.name}
                </option>

              ))}

            </select>

          </label>


          <label className="block">

            <span className="text-sm font-medium">
              Your locality
            </span>

            <select
              disabled={loading}
              value={locality}
              onChange={(e) =>
                setLocality(
                  e.target.value as Locality
                )
              }
              className="w-full border rounded-lg p-3 mt-2"
            >

              {Object.keys(LOCATIONS).map(
                (place) => (

                  <option key={place}>
                    {place}
                  </option>

                )
              )}

            </select>

          </label>


          <button
            disabled={loading || !service}
            onClick={findWorkers}
            className="bg-green-800 text-white rounded-lg p-3 self-end flex items-center justify-center gap-2"
          >

            {loading ? (
              <LoaderCircle
                className="animate-spin"
                size={20}
              />
            ) : (
              <Sparkles size={20} />
            )}

            {loading
              ? "Finding matches..."
              : "Find AI matches"}

          </button>

        </div>


        <label className="flex items-center gap-3 mt-5 text-sm">

          <input
            type="checkbox"
            checked={bookableOnly}
            disabled={loading}
            onChange={(e) =>
              setBookableOnly(e.target.checked)
            }
          />

          Show bookable professionals only

        </label>

      </div>


      {error && (

        <div className="bg-red-50 text-red-700 rounded-lg p-4 mb-6">
          {error}
        </div>

      )}


      {searched && (

        <div className="mb-6">

          <h2 className="text-2xl font-bold">
            Recommended professionals
          </h2>

          <p className="text-stone-500 text-sm mt-2">
            {workers.length} results ranked by
            machine learning
          </p>

          <p className="text-xs text-stone-500 mt-2">
            Match scores are relative model scores
            trained on synthetic data, not guaranteed
            probabilities of service success.
          </p>

        </div>

      )}


      {searched && workers.length === 0 && (

        <div className="bg-white border rounded-xl p-8 text-center">
          No eligible professionals found.
        </div>

      )}


      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">

        {workers.map((worker, index) => (

          <article
            key={worker.id}
            className="bg-white border rounded-xl p-6"
          >

            <div className="flex items-center justify-between mb-5">

              <span className="text-sm font-semibold text-stone-500">
                Rank #{index + 1}
              </span>

              {index === 0 && (

                <span className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full">
                  Top model match
                </span>

              )}

            </div>


            <div className="flex items-center gap-4">

              <div className="bg-green-100 text-green-800 rounded-full w-14 h-14 flex items-center justify-center">

                <UserRound />

              </div>

              <div>

                <h3 className="font-bold text-lg">
                  {worker.full_name}
                </h3>

                <p className="text-stone-500 text-sm">
                  {services.find(
                    (s) => s.id === worker.service_id
                  )?.name}
                </p>

              </div>

            </div>


            <div className="mt-6">

              <div className="flex justify-between items-center mb-2">

                <span className="text-sm text-stone-500">
                  AI match score
                </span>

                <span className="text-green-800 font-bold">
                  {worker.match_score?.toFixed(1)}/100
                </span>

              </div>

              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">

                <div
                  className="h-full bg-green-700 rounded-full"
                  style={{
                    width: `${worker.match_score || 0}%`
                  }}
                />

              </div>

            </div>


            <div className="space-y-3 mt-6 text-sm text-stone-600">

              <p className="flex items-center gap-2">

                <MapPin size={16} />

                {worker.locality}
                {" · "}
                {worker.distance_km?.toFixed(1)} km

              </p>

              <p className="flex items-center gap-2">

                <Star
                  size={16}
                  className="text-amber-500"
                />

                {worker.rating || "Not rated yet"}

              </p>

              <p className="flex items-center gap-2">

                <Briefcase size={16} />

                {worker.experience_years} years experience

              </p>

              <p>
                Completed jobs: {worker.completed_jobs}
              </p>

            </div>


            {worker.cold_start && (

              <p className="text-xs text-stone-500 mt-4">
                New professional — limited performance history.
              </p>

            )}


            <div className="flex justify-between items-center border-t mt-5 pt-5">

              <strong className="text-xl">
                ₹{worker.hourly_rate}
                <span className="text-sm font-normal">
                  /hr
                </span>
              </strong>

              {worker.is_demo ? (

                <span className="text-xs bg-stone-100 px-3 py-2 rounded-lg">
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

    </div>

  );
}


export default function RecommendationsPage() {

  return (

    <ProtectedRoute roles={["user"]}>

      <RecommendationContent />

    </ProtectedRoute>

  );
}
