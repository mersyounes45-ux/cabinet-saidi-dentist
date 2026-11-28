import { useEffect, useState, type FormEvent } from "react";
import {
  deleteBooking,
  getAdminSession,
  listAdminBookings,
  signInAdmin,
  signOutAdmin,
  updateStatus,
  type AdminSession,
  type Booking,
} from "../lib/bookings";

export function AdminPanel() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((s) => {
        if (!active) return;
        setSession(s);
        if (s) {
          void loadBookings();
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadBookings() {
    setLoading(true);
    setErrorMsg("");
    try {
      const rows = await listAdminBookings();
      setBookings(rows);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذر تحميل الحجوزات");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const s = await signInAdmin(email.trim(), password);
      setSession(s);
      await loadBookings();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "بيانات الدخول غير صحيحة");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await signOutAdmin();
    setSession(null);
    setBookings([]);
  }

  async function handleStatusChange(id: string, status: string) {
    setBusyId(id);
    setErrorMsg("");
    try {
      await updateStatus(id, status);
      await loadBookings();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذر تحديث الحالة");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setErrorMsg("");
    try {
      await deleteBooking(id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذر حذف الحجز");
    } finally {
      setBusyId(null);
    }
  }

  if (checkingSession) {
    return <div style={{ padding: 24, textAlign: "center" }}>جاري التحقق من الجلسة...</div>;
  }

  if (!session) {
    return (
      <div style={{ maxWidth: 400, margin: "60px auto", padding: 24, border: "1px solid #ddd", borderRadius: 12 }}>
        <h2 style={{ marginTop: 0 }}>دخول الإدارة</h2>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            placeholder="البريد الإلكتروني"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: 10 }}
          />
          <input
            type="password"
            placeholder="كلمة المرور"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 10 }}
          />
          {authError && <p style={{ color: "crimson", margin: 0 }}>{authError}</p>}
          <button type="submit" disabled={authLoading} style={{ padding: 10, cursor: "pointer" }}>
            {authLoading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, margin: "32px auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>لوحة إدارة الحجوزات</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => void loadBookings()} disabled={loading}>
            تحديث
          </button>
          <button type="button" onClick={() => void handleLogout()}>
            خروج
          </button>
        </div>
      </div>

      {errorMsg && <p style={{ color: "crimson" }}>{errorMsg}</p>}
      {loading && <p>جاري تحميل الحجوزات...</p>}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ borderBottom: "1px solid #ccc", padding: 8, textAlign: "start" }}>الاسم</th>
              <th style={{ borderBottom: "1px solid #ccc", padding: 8, textAlign: "start" }}>الهاتف</th>
              <th style={{ borderBottom: "1px solid #ccc", padding: 8, textAlign: "start" }}>الخدمة</th>
              <th style={{ borderBottom: "1px solid #ccc", padding: 8, textAlign: "start" }}>الحالة</th>
              <th style={{ borderBottom: "1px solid #ccc", padding: 8, textAlign: "start" }}>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>{b.full_name ?? b.name ?? "-"}</td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>{b.phone ?? "-"}</td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>{b.service ?? "-"}</td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  <select
                    value={b.status ?? "pending"}
                    disabled={busyId === b.id}
                    onChange={(e) => void handleStatusChange(b.id, e.target.value)}
                  >
                    <option value="pending">قيد الانتظار</option>
                    <option value="confirmed">مؤكد</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleDelete(b.id)}
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
