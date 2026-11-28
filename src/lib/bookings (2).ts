export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface Booking {
  id: string;
  name: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  notes?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface NewBookingInput {
  name: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  notes?: string;
}

export interface AdminSession {
  access_token: string;
  email: string;
}

const SUPABASE_URL =
  (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() || "";
const SUPABASE_ANON_KEY =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || "";

const isRemote = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const LOCAL_BOOKINGS_KEY = "cabinet_saidi_bookings_v1";
const ADMIN_SESSION_KEY = "cabinet_saidi_admin_session_v1";

function readLocalBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(items: Booking[]): void {
  try {
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

export function getAdminSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (parsed && typeof parsed.access_token === "string" && typeof parsed.email === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setAdminSession(session: AdminSession | null): void {
  try {
    if (session) {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    /* ignore */
  }
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password.trim()) {
    throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
  }

  if (!isRemote) {
    const demoSession: AdminSession = {
      access_token: "local-demo-token",
      email: cleanEmail,
    };
    setAdminSession(demoSession);
    return demoSession;
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ email: cleanEmail, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.msg || "فشل تسجيل الدخول.");
  }

  const session: AdminSession = {
    access_token: String(data.access_token),
    email: String(data.user?.email || cleanEmail),
  };
  setAdminSession(session);
  return session;
}

export async function signOutAdmin(): Promise<void> {
  const current = getAdminSession();
  setAdminSession(null);

  if (isRemote && current?.access_token && current.access_token !== "local-demo-token") {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${current.access_token}`,
      },
    }).catch(() => undefined);
  }
}

interface Row {
  id: string;
  full_name: string;
  phone: string;
  service: string;
  appointment_date: string;
  time_slot: string;
  notes: string | null;
  status: BookingStatus | null;
  created_at: string | null;
}

const fromRow = (r: Row): Booking => ({
  id: r.id,
  name: r.full_name,
  phone: r.phone,
  service: r.service,
  date: r.appointment_date,
  time: r.time_slot,
  notes: r.notes ?? undefined,
  status: r.status ?? "pending",
  createdAt: r.created_at ?? new Date().toISOString(),
});

function authHeaders(accessToken?: string): Record<string, string> {
  const token = accessToken || getAdminSession()?.access_token || SUPABASE_ANON_KEY;
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
  };
}

export async function listBookings(accessToken?: string): Promise<Booking[]> {
  if (!isRemote) {
    return readLocalBookings().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/appointments?select=*&order=created_at.desc`,
    {
      method: "GET",
      headers: authHeaders(accessToken),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || "تعذر تحميل الحجوزات.");
  }

  const rows = (await res.json()) as Row[];
  return Array.isArray(rows) ? rows.map(fromRow) : [];
}

export async function createBooking(input: NewBookingInput): Promise<Booking> {
  if (!isRemote) {
    const created: Booking = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      service: input.service.trim(),
      date: input.date,
      time: input.time,
      notes: input.notes?.trim() || undefined,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...readLocalBookings()];
    writeLocalBookings(next);
    return created;
  }

  const payload = {
    full_name: input.name.trim(),
    phone: input.phone.trim(),
    service: input.service.trim(),
    appointment_date: input.date,
    time_slot: input.time,
    notes: input.notes?.trim() || null,
    status: "pending" as BookingStatus,
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/appointments`, {
    method: "POST",
    headers: {
      ...authHeaders(SUPABASE_ANON_KEY),
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || "تعذر إرسال الحجز.");
  }

  const rows = (await res.json()) as Row[];
  return fromRow(rows[0]);
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
  accessToken?: string
): Promise<Booking> {
  if (!isRemote) {
    const items = readLocalBookings();
    let updated: Booking | null = null;
    const next = items.map((item) => {
      if (item.id === id) {
        updated = { ...item, status };
        return updated;
      }
      return item;
    });
    writeLocalBookings(next);
    if (!updated) throw new Error("الحجز غير موجود.");
    return updated;
  }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/appointments?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: {
        ...authHeaders(accessToken),
        Prefer: "return=representation",
      },
      body: JSON.stringify({ status }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || "تعذر تحديث حالة الحجز.");
  }

  const rows = (await res.json()) as Row[];
  return fromRow(rows[0]);
}

export async function deleteBooking(id: string, accessToken?: string): Promise<void> {
  if (!isRemote) {
    const next = readLocalBookings().filter((item) => item.id !== id);
    writeLocalBookings(next);
    return;
  }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/appointments?id=eq.${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: authHeaders(accessToken),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || "تعذر حذف الحجز.");
  }
}
