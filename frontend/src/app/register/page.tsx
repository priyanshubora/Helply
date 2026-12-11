
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleRegister(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const { data, error } =
        await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

      if (error) throw error;

      if (data.session) {
        router.replace("/dashboard");
      } else {
        setMessage(
          "Check your email to confirm your account, then log in."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed"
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
          JOIN HELPLY
        </p>

        <h1 className="text-3xl font-bold">
          Create your account
        </h1>

        <p className="text-stone-500 mt-2 mb-8">
          Find reliable local help in a few clicks.
        </p>

        <form
          onSubmit={handleRegister}
          className="space-y-5"
        >
          <div>
            <label className="block text-sm mb-2">
              Full name
            </label>

            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
              maxLength={100}
            />
          </div>

          <div>
            <label className="block text-sm mb-2">
              Email address
            </label>

            <input
              className={inputClass}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm mb-2">
              Password
            </label>

            <input
              className={inputClass}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          {message && (
            <p className="text-sm text-green-700">
              {message}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full bg-green-800 text-white py-3 rounded-lg font-medium"
          >
            {loading
              ? "Creating account..."
              : "Create account"}
          </button>
        </form>

        <p className="text-center text-sm mt-6 text-stone-500">
          Already have an account?{" "}

          <Link
            href="/login"
            className="text-green-800 font-semibold"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
