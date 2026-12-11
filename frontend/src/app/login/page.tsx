
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (error) throw error;

      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError) throw profileError;

      if (profile.role === "admin") {
        router.replace("/admin/dashboard");
      } else if (profile.role === "worker") {
        router.replace("/worker/dashboard");
      } else {
        router.replace("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed"
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-stone-300 rounded-lg px-4 py-3 outline-none focus:border-green-700";

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-5 py-12">

      <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-8">

        <p className="text-green-800 font-semibold text-sm mb-3">
          WELCOME BACK
        </p>

        <h1 className="text-3xl font-bold">
          Log in to Helply
        </h1>

        <p className="text-stone-500 mt-2 mb-8">
          Your everyday help is just a click away.
        </p>

        <form
          onSubmit={handleLogin}
          className="space-y-5"
        >
          <div>
            <label className="block text-sm mb-2">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-sm mb-2">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full bg-green-800 text-white py-3 rounded-lg font-medium"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="text-center text-sm mt-6 text-stone-500">
          New to Helply?{" "}

          <Link
            href="/register"
            className="text-green-800 font-semibold"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
