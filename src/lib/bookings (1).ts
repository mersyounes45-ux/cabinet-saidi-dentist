/**
 * Booking data service (Supabase REST + localStorage fallback).
 * Table columns: id, full_name, phone, service, appointment_date, time_slot, notes, status, created_at
 */
import { todayISO } from "./schedule";
import { dictionaries, type ServiceId } from "../i18n";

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
const headers = (): Record<string, string> => {
  const h: Record<string, string> = {
    apikey: SUPABASE_KEY as string,
    "Content-Type": "application/json",
  };
  // Legacy anon keys are JWTs (start with "eyJ"). New "sb_publishable_" keys must not be sent as Bearer.
  if (SUPABASE_KEY && SUPABASE_KEY.startsWith("eyJ")) h.Authorization = `Bearer ${SUPABASE_KEY}`;
  return h;
};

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
  time: (r.time_slot || "").slice(0, 5),
  notes: r.notes ?? "",
  status: r.status ?? "pending",
  createdAt: r.created_at ?? new Date().toISOString(),
});

async function remote<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}${path}`, {
    ...init,
    headers: { ...headers(), ...((init?.headers as Record<string, string>) || {}) },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${msg}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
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
      // Only taken date/time pairs (no patient data) via a secure DB function.
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_taken_slots`, {
        method: "POST",
        headers: headers(),
        body: "{}",
      });
      if (!res.ok) throw new Error(`Supabase ${res.status}`);
      const rows = (await res.json()) as { appointment_date: string; time_slot: string }[];
      return (rows || []).map((r) => ({
        id: `slot-${r.appointment_date}-${r.time_slot}`,
        name: "—",
        phone: "",
        service: "",
        date: r.appointment_date,
        time: (r.time_slot || "").slice(0, 5),
        notes: "",
        status: "confirmed" as BookingStatus,
        createdAt: "",
      }));
    } catch (e) {
      console.warn("Supabase unavailable.", e);
      return [];
    }
  }
  return readLocal().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export async function createBooking(data: NewBooking): Promise<Booking> {
  if (isRemote) {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    // return=minimal: no read-back needed, so an INSERT-only policy is enough.
    // The table always stores the service name in French, whatever language the visitor used.
    const serviceFr = dictionaries.fr.services.items[data.service as ServiceId]?.title ?? data.service;
    try {
      await remote<void>("", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          id,
          full_name: data.name,
          phone: data.phone,
          service: serviceFr,
          appointment_date: data.date,
          time_slot: data.time,
          notes: data.notes || null,
          status: "pending",
          created_at: createdAt,
        }),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      // 409 / 23505 = unique constraint: someone already booked this date + time.
      if (msg.includes("409") || msg.includes("23505")) throw new Error("SLOT_TAKEN");
      throw err;
    }
    return { ...data, id, status: "pending", createdAt };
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
