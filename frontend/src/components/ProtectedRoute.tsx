
"use client";

import { useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types";

export default function ProtectedRoute({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: UserRole[];
}) {
  const { user, profile, loading, error } = useAuth();

  const router = useRouter();

  const unauthorized =
    !!profile &&
    !!roles &&
    !roles.includes(profile.role);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
    } else if (unauthorized) {
      router.replace("/");
    }
  }, [user, loading, unauthorized, router]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoaderCircle className="animate-spin text-emerald-700" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 text-center text-red-600">
        {error}
      </div>
    );
  }

  if (!user || !profile || unauthorized) {
    return null;
  }

  return <>{children}</>;
}
