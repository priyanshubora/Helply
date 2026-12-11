
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  HandHeart,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, profile, signOut, loading } = useAuth();

  const [open, setOpen] = useState(false);

  const router = useRouter();

  const dashboard =
    profile?.role === "admin"
      ? "/admin/dashboard"
      : profile?.role === "worker"
      ? "/worker/dashboard"
      : "/dashboard";

  async function handleLogout() {
    try {
      await signOut();
      setOpen(false);
      router.replace("/");
    } catch {
      alert("Unable to sign out. Please try again.");
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-[#fafaf7]">
      <nav className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">

        <Link
          href="/"
          className="flex items-center gap-2 text-green-800"
        >
          <HandHeart size={30} />

          <span className="text-3xl font-bold tracking-tight">
            helply.
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          <Link href="/#services">Services</Link>
          <Link href="/#how-it-works">How it works</Link>

          {user && (
            <Link href={dashboard}>Dashboard</Link>
          )}
        </div>

        <div className="hidden md:flex items-center gap-4">
          {!loading && (
            user ? (
              <>
                <span className="text-sm text-stone-600">
                  {profile?.full_name || user.email}
                </span>

                <button
                  onClick={handleLogout}
                  className="p-3 border rounded-lg hover:bg-stone-100"
                  aria-label="Sign out"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link href="/login">Log in</Link>

                <Link
                  href="/register"
                  className="bg-green-800 text-white px-5 py-3 rounded-lg"
                >
                  Get started
                </Link>
              </>
            )
          )}
        </div>

        <button
          className="md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t px-6 py-5 flex flex-col gap-5">
          <Link
            href="/#services"
            onClick={() => setOpen(false)}
          >
            Services
          </Link>

          <Link
            href="/#how-it-works"
            onClick={() => setOpen(false)}
          >
            How it works
          </Link>

          {user ? (
            <>
              <Link
                href={dashboard}
                onClick={() => setOpen(false)}
              >
                Dashboard
              </Link>

              <button
                onClick={handleLogout}
                className="text-left text-red-600"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
              >
                Login
              </Link>

              <Link
                href="/register"
                onClick={() => setOpen(false)}
              >
                Register
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
