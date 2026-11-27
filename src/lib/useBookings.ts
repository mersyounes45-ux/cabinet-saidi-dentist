import { useCallback, useEffect, useState } from "react";
import { createBooking, deleteBooking, listBookings, resetDemo, updateStatus, type Booking, type BookingStatus, type NewBooking } from "./bookings";

export function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setBookings(await listBookings());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = useCallback(
    async (data: NewBooking) => {
      const b = await createBooking(data);
      await refresh();
      return b;
    },
    [refresh]
  );

  const setStatus = useCallback(
    async (id: string, status: BookingStatus) => {
      setBookings((l) => l.map((b) => (b.id === id ? { ...b, status } : b)));
      try {
        await updateStatus(id, status);
      } finally {
        await refresh();
      }
    },
    [refresh]
  );

  const remove = useCallback(
    async (id: string) => {
      setBookings((l) => l.filter((b) => b.id !== id));
      try {
        await deleteBooking(id);
      } finally {
        await refresh();
      }
    },
    [refresh]
  );

  const reset = useCallback(async () => {
    resetDemo();
    await refresh();
  }, [refresh]);

  return { bookings, loading, add, setStatus, remove, reset };
}

export type BookingsApi = ReturnType<typeof useBookings>;
