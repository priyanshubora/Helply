
"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import BookingList from "@/components/BookingList";
import { useAuth } from "@/context/AuthContext";

function CustomerBookings() {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <BookingList
        mode="user"
        ownerId={user!.id}
      />
    </div>
  );
}

export default function BookingsPage() {
  return (
    <ProtectedRoute roles={["user"]}>
      <CustomerBookings />
    </ProtectedRoute>
  );
}
