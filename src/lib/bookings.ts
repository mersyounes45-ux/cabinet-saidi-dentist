/**
 * Booking data service.
 *
 * - If VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, records are read/written
 *   through the Supabase REST API (PostgREST) on the `appointments` table.
 * - Otherwise it falls back to localStorage (demo storage) with seeded sample data.
 *
 * Suggested Supabase table (SQL):
 *
 *   create table appointments (
 *     id uuid primary key default gen_random_uuid(),
 *     name text not null,
 *     phone text not null,
 *     service text not null,
 *     date date not null,
 *     time text not null,
 *     notes text,
 *     status text not null default 'pending',
 *     created_at timestamptz not null default now()
 *   );
 *   alter table appointments enable row level security;
 *   -- add policies that fit your needs (e.g. anon insert; authenticated select/update).
 */
import { todayISO } from "./schedule";

export type BookingStatus = "pending" | "confirmed";

export interface Booking {
  id: string;
  name: string;
  phone: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export type NewBooking = Omit<Booking, "id" | "status" | "createdAt">;

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const TABLE = (import.meta.env.VITE_SUPABASE_TABLE as string | undefined) || "appointments";
const LS_KEY = "dr-saidi-appointments-v1";

export const isRemote = Boolean(SUPABASE_URL && SUPABASE_KEY);

/* ---------------- Remote (Supabase REST) ---------------- */
const headers = () => ({
  apikey: SUPABASE_KEY as string,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
});

interface Row {
  id: string;
  name: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  notes: string | null;
  status: BookingStatus;
  created_at: string;
}
const fromRow = (r: Row): Booking => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  service: r.service,
  date: r.date,
  time: r.time.slice(0, 5),
  notes: r.notes ?? "",
  status: r.status,
  createdAt: r.created_at,
});

async function remote<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}${path}`, { ...init, headers: { ...headers(), ...(init?.headers || {}) } });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/* ---------------- Local demo storage ---------------- */
function seed(): Booking[] {
  const base = new Date();
  const mk = (offset: number) => {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    if (d.getDay() === 5) d.setDate(d.getDate() + 1); // skip Friday
    return todayISO(d);
  };
  const now = new Date().toISOString();
  return [
    { id: "demo-1", name: "Amine Bouzid", phone: "0555 12 34 56", service: "checkup", date: mk(1), time: "09:00", notes: "", status: "confirmed", createdAt: now },
    { id: "demo-2", name: "Samira Haddad", phone: "0661 22 45 78", service: "whitening", date: mk(2), time: "10:30", notes: "Dents sensibles", status: "pending", createdAt: now },
    { id: "demo-3", name: "Yacine Meziane", phone: "0770 98 76 54", service: "ortho", date: mk(3), time: "14:00", notes: "", status: "pending", createdAt: now },
    { id: "demo-4", name: "Nadia Khelifi", phone: "0550 31 20 11", service: "fillings", date: mk(4), time: "11:00", notes: "", status: "confirmed", createdAt: now },
  ];
}

function readLocal(): Booking[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as Booking[];
  } catch {
    /* ignore */
  }
  const s = seed();
  writeLocal(s);
  return s;
}
function writeLocal(list: Booking[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/* ---------------- Public API ---------------- */
export async function listBookings(): Promise<Booking[]> {
  if (isRemote) {
    try {
      const rows = await remote<Row[]>("?select=*&order=created_at.desc");
      return rows.map(fromRow);
    } catch (e) {
      console.warn("Supabase unavailable, using local demo data.", e);
    }
  }
  return readLocal().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export async function createBooking(data: NewBooking): Promise<Booking> {
  if (isRemote) {
    const rows = await remote<Row[]>("", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...data, notes: data.notes || null, status: "pending" }),
    });
    return fromRow(rows[0]);
  }
  const b: Booking = {
    ...data,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  writeLocal([...readLocal(), b]);
  return b;
}

export async function updateStatus(id: string, status: BookingStatus): Promise<void> {
  if (isRemote && !id.startsWith("local-") && !id.startsWith("demo-")) {
    await remote(`?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) });
    return;
  }
  writeLocal(readLocal().map((b) => (b.id === id ? { ...b, status } : b)));
}

export async function deleteBooking(id: string): Promise<void> {
  if (isRemote && !id.startsWith("local-") && !id.startsWith("demo-")) {
    await remote(`?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    return;
  }
  writeLocal(readLocal().filter((b) => b.id !== id));
}

export function resetDemo() {
  writeLocal(seed());
}
