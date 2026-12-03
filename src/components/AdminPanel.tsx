import React, { useEffect, useMemo, useState } from "react";
import {
  Booking,
  BookingStatus,
  AdminSession,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  listBookings,
  updateBookingStatus,
  deleteBooking,
} from "../lib/bookings";

const STATUS_META: Record<string, { normalized: BookingStatus; label: string; className: string }> = {
  pending: {
    normalized: "pending",
    label: "قيد الانتظار",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  "en attente": {
    normalized: "pending",
    label: "قيد الانتظار",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  confirmed: {
    normalized: "confirmed",
    label: "مؤكد",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  confirmé: {
    normalized: "confirmed",
    label: "مؤكد",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  cancelled: {
    normalized: "cancelled",
    label: "ملغي",
    className: "bg-rose-100 text-rose-800 border-rose-200",
  },
  annulé: {
    normalized: "cancelled",
    label: "ملغي",
    className: "bg-rose-100 text-rose-800 border-rose-200",
  },
};

function getStatusInfo(rawStatus: unknown) {
  const key = String(rawStatus ?? "pending").trim().toLowerCase();
  return (
    STATUS_META[key] ?? {
      normalized: "pending" as BookingStatus,
      label: String(rawStatus || "قيد الانتظار"),
      className: "bg-slate-100 text-slate-700 border-slate-200",
    }
  );
}

type BookingRowView = {
  id: string;
  fullName: string;
  phone: string;
  service: string;
  appointmentDate: string;
  timeSlot: string;
  notes: string;
  rawStatus: string;
  normalizedStatus: BookingStatus;
};

function normalizeBooking(item: Booking): BookingRowView {
  const rec = item as unknown as Record<string, unknown>;
  const statusInfo = getStatusInfo(rec.status);
  return {
    id: String(rec.id ?? ""),
    fullName: String(rec.full_name ?? rec.name ?? "—"),
    phone: String(rec.phone ?? "—"),
    service: String(rec.service ?? "—"),
    appointmentDate: String(rec.appointment_date ?? rec.preferred_date ?? rec.date ?? "—"),
    timeSlot: String(rec.time_slot ?? rec.preferred_time ?? rec.time ?? "—"),
    notes: String(rec.notes ?? ""),
    rawStatus: String(rec.status ?? "En attente"),
    normalizedStatus: statusInfo.normalized,
  };
}

export function AdminPanel() {
  const [session, setSession] = useState<AdminSession | null>(() => getAdminSession());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBookings = async (currentSession?: AdminSession | null) => {
    setLoading(true);
    setError(null);
    try {
      const data = await listBookings(currentSession?.access_token);
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر جلب الحجوزات.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      loadBookings(session);
    }
  }, [session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const nextSession = await signInAdmin(email, password);
      setSession(nextSession);
      setPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "فشل تسجيل الدخول.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setSession(null);
    setBookings([]);
  };

  const handleStatusChange = async (id: string, status: BookingStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateBookingStatus(id, status, session?.access_token);
      setBookings((prev) =>
        prev.map((item) => {
          const itemId = String((item as unknown as Record<string, unknown>).id ?? "");
          return itemId === id ? (updated ?? item) : item;
        })
      );
      await loadBookings(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحديث الحالة.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteBooking(id, session?.access_token);
      setBookings((prev) =>
        prev.filter((item) => String((item as unknown as Record<string, unknown>).id ?? "") !== id)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حذف الحجز.");
    } finally {
      setBusyId(null);
    }
  };

  const normalizedRows = useMemo(() => bookings.map(normalizeBooking), [bookings]);

  const stats = useMemo(() => {
    return {
      total: normalizedRows.length,
      pending: normalizedRows.filter((b) => b.normalizedStatus === "pending").length,
      confirmed: normalizedRows.filter((b) => b.normalizedStatus === "confirmed").length,
      cancelled: normalizedRows.filter((b) => b.normalizedStatus === "cancelled").length,
    };
  }, [normalizedRows]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalizedRows.filter((b) => {
      const matchesStatus = filter === "all" || b.normalizedStatus === filter;
      const matchesQuery =
        !q ||
        b.fullName.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.service.toLowerCase().includes(q) ||
        b.appointmentDate.toLowerCase().includes(q) ||
        b.timeSlot.toLowerCase().includes(q) ||
        b.notes.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [normalizedRows, filter, search]);

  if (!session) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-slate-900">لوحة إدارة العيادة</h1>
            <p className="text-sm text-slate-500 mt-1">سجّل الدخول للوصول إلى مواعيد المرضى</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@clinic.dz"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {authError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-medium py-2.5 text-sm transition"
            >
              {authLoading ? "جاري الدخول..." : "تسجيل الدخول"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">لوحة إدارة الحجوزات</h1>
            <p className="text-sm text-slate-500 mt-0.5">{session.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadBookings(session)}
              disabled={loading}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-medium"
            >
              {loading ? "جاري التحديث..." : "تحديث"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-sm font-medium"
            >
              خروج
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">إجمالي الحجوزات</div>
            <div className="text-2xl font-bold mt-1">{stats.total}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-amber-700">قيد الانتظار</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{stats.pending}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-emerald-700">مؤكدة</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.confirmed}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-rose-700">ملغاة</div>
            <div className="text-2xl font-bold text-rose-700 mt-1">{stats.cancelled}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "الكل"],
                ["pending", "قيد الانتظار"],
                ["confirmed", "مؤكد"],
                ["cancelled", "ملغي"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  filter === key
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم، الهاتف، التاريخ، الفترة، أو الخدمة..."
            className="w-full md:w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading && normalizedRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">جاري تحميل الحجوزات...</div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">لا توجد حجوزات مطابقة.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4">المريض</th>
                    <th className="py-3 px-4">الهاتف</th>
                    <th className="py-3 px-4">الخدمة</th>
                    <th className="py-3 px-4">الموعد والفترة</th>
                    <th className="py-3 px-4">الحالة</th>
                    <th className="py-3 px-4">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBookings.map((booking) => {
                    const badge = getStatusInfo(booking.rawStatus);
                    const isBusy = busyId === booking.id;
                    return (
                      <tr key={booking.id || `${booking.phone}-${booking.appointmentDate}`} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium">
                          <div>{booking.fullName}</div>
                          {booking.notes && (
                            <div className="text-xs text-slate-500 mt-0.5">{booking.notes}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{booking.phone}</td>
                        <td className="py-3 px-4 whitespace-nowrap">{booking.service}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {booking.appointmentDate} — {booking.timeSlot}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || booking.normalizedStatus === "confirmed"}
                              onClick={() => handleStatusChange(booking.id, "confirmed")}
                              className="rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-2.5 py-1 text-xs font-medium"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || booking.normalizedStatus === "cancelled"}
                              onClick={() => handleStatusChange(booking.id, "cancelled")}
                              className="rounded-md bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white px-2.5 py-1 text-xs font-medium"
                            >
                              إلغاء
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(booking.id)}
                              className="rounded-md bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white px-2.5 py-1 text-xs font-medium"
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;
