import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLang } from "../lang";
import { todayISO } from "../lib/schedule";
import { formatDate } from "./BookingForm";

const BASE = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, "");
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const SESSION_KEY = "saidi-admin-token";

type Status = "pending" | "confirmed";

interface Row {
  id: string;
  full_name: string;
  phone: string;
  service: string;
  appointment_date: string;
  time_slot: string;
  notes: string | null;
  status: Status | null;
  created_at: string | null;
}

const L = {
  ar: {
    title: "لوحة إدارة الحجوزات", email: "البريد الإلكتروني", password: "كلمة السر", login: "دخول",
    logout: "خروج", refresh: "تحديث", all: "الكل", pending: "قيد الانتظار", confirmed: "مؤكد",
    confirm: "تأكيد", unconfirm: "إلغاء التأكيد", del: "حذف", call: "اتصال", wa: "واتساب",
    search: "ابحث بالاسم أو الهاتف أو الخدمة…", empty: "لا توجد حجوزات.", past: "إظهار المواعيد السابقة",
    badLogin: "البريد أو كلمة السر غير صحيحة.", loadErr: "تعذّر تحميل البيانات.",
    expired: "انتهت الجلسة، سجّل الدخول من جديد.", confirmDel: "هل تريد حذف هذا الحجز نهائياً؟",
    service: "الخدمة", date: "التاريخ", time: "الوقت", notes: "ملاحظات", loading: "جارٍ التحميل…",
  },
  fr: {
    title: "Gestion des rendez-vous", email: "E-mail", password: "Mot de passe", login: "Connexion",
    logout: "Déconnexion", refresh: "Actualiser", all: "Tous", pending: "En attente", confirmed: "Confirmé",
    confirm: "Confirmer", unconfirm: "Annuler la confirmation", del: "Supprimer", call: "Appeler", wa: "WhatsApp",
    search: "Rechercher nom, téléphone, soin…", empty: "Aucun rendez-vous.", past: "Afficher les rendez-vous passés",
    badLogin: "E-mail ou mot de passe incorrect.", loadErr: "Impossible de charger les données.",
    expired: "Session expirée, reconnectez-vous.", confirmDel: "Supprimer définitivement ce rendez-vous ?",
    service: "Soin", date: "Date", time: "Heure", notes: "Remarques", loading: "Chargement…",
  },
};

const waNumber = (p: string) => {
  const d = p.replace(/\D/g, "").replace(/^00/, "");
  return d.startsWith("213") ? d : "213" + d.replace(/^0/, "");
};

export function AdminPage() {
  const { lang } = useLang();
  const t = L[lang];

  const [token, setToken] = useState<string | null>(() => {
    try { return sessionStorage.getItem(SESSION_KEY); } catch { return null; }
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");
  const [showPast, setShowPast] = useState(false);

  const logout = useCallback((msg = "") => {
    setToken(null);
    setRows([]);
    setError(msg);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  }, []);

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${BASE}/rest/v1/appointments${path}`, {
        ...init,
        headers: {
          apikey: KEY as string,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...((init?.headers as Record<string, string>) || {}),
        },
      });
      if (res.status === 401) {
        logout(t.expired);
        throw new Error("401");
      }
      if (!res.ok) throw new Error(String(res.status));
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    },
    [token, logout, t.expired]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows((await api("?select=*&order=appointment_date.asc,time_slot.asc")) as Row[]);
    } catch (e) {
      if (!(e instanceof Error && e.message === "401")) setError(t.loadErr);
    } finally {
      setLoading(false);
    }
  }, [api, t.loadErr]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const login = async (ev: FormEvent) => {
    ev.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: KEY as string, "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        setError(t.badLogin);
      } else {
        try { sessionStorage.setItem(SESSION_KEY, data.access_token); } catch { /* ignore */ }
        setToken(data.access_token);
        setPassword("");
      }
    } catch {
      setError(t.loadErr);
    } finally {
      setLoading(false);
    }
  };

  const setStatus = async (id: string, status: Status) => {
    setRows((l) => l.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      await api(`?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) });
    } catch { /* reloaded below */ }
    load();
  };

  const remove = async (id: string) => {
    if (!window.confirm(t.confirmDel)) return;
    setRows((l) => l.filter((r) => r.id !== id));
    try {
      await api(`?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch { /* reloaded below */ }
    load();
  };

  const today = todayISO();
  const view = useMemo(
    () =>
      rows.filter((r) => {
        const st = r.status ?? "pending";
        if (filter !== "all" && st !== filter) return false;
        if (!showPast && r.appointment_date < today) return false;
        return `${r.full_name} ${r.phone} ${r.service}`.toLowerCase().includes(q.toLowerCase());
      }),
    [rows, filter, q, showPast, today]
  );

  const card = "rounded-3xl bg-white p-6 shadow-xl shadow-teal-900/5 ring-1 ring-slate-200 sm:p-8";
  const input =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/15";
  const pill = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-bold transition ${
      active ? "bg-teal-600 text-white shadow" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-teal-700"
    }`;

  if (!BASE || !KEY) return <div className={card}>Supabase non configuré.</div>;

  if (!token) {
    return (
      <form onSubmit={login} className={`${card} mx-auto max-w-md`}>
        <h3 className="text-2xl font-extrabold text-slate-900">{t.title}</h3>
        <div className="mt-6 space-y-4">
          <input dir="ltr" type="email" className={input} placeholder={t.email} value={email} onChange={(x) => setEmail(x.target.value)} autoComplete="username" required />
          <input dir="ltr" type="password" className={input} placeholder={t.password} value={password} onChange={(x) => setPassword(x.target.value)} autoComplete="current-password" required />
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}
        <button type="submit" disabled={loading} className="mt-6 w-full rounded-full bg-teal-600 px-8 py-3.5 text-lg font-bold text-white hover:bg-teal-700 disabled:opacity-60">
          {loading ? t.loading : t.login}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl font-extrabold text-slate-900">
          {t.title} <span className="text-base font-bold text-slate-500">({view.length})</span>
        </h3>
        <div className="flex gap-2">
          <button type="button" onClick={load} className={pill(false)}>{t.refresh}</button>
          <button type="button" onClick={() => logout()} className={pill(false)}>{t.logout}</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "confirmed"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={pill(filter === f)}>{t[f]}</button>
        ))}
      </div>

      <input className={input} placeholder={t.search} value={q} onChange={(x) => setQ(x.target.value)} />

      <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
        <input type="checkbox" checked={showPast} onChange={(x) => setShowPast(x.target.checked)} />
        {t.past}
      </label>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}
      {loading && <p className="text-sm font-semibold text-slate-500">{t.loading}</p>}
      {!loading && view.length === 0 && <p className="rounded-2xl bg-white p-6 text-center font-semibold text-slate-500 ring-1 ring-slate-200">{t.empty}</p>}

      <ul className="space-y-3">
        {view.map((r) => {
          const st = r.status ?? "pending";
          return (
            <li key={r.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-extrabold text-slate-900">{r.full_name}</p>
                  <p dir="ltr" className="text-sm font-semibold text-slate-600">{r.phone}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${st === "confirmed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {t[st]}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-sm">
                <div className="flex justify-between gap-4"><dt className="font-semibold text-slate-500">{t.service}</dt><dd className="font-bold text-slate-900">{r.service}</dd></div>
                <div className="flex justify-between gap-4"><dt className="font-semibold text-slate-500">{t.date}</dt><dd className="font-bold text-slate-900">{formatDate(r.appointment_date, lang)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="font-semibold text-slate-500">{t.time}</dt><dd className="font-bold text-slate-900">{(r.time_slot || "").slice(0, 5)}</dd></div>
                {r.notes && <div className="flex justify-between gap-4"><dt className="font-semibold text-slate-500">{t.notes}</dt><dd className="text-slate-800">{r.notes}</dd></div>}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setStatus(r.id, st === "confirmed" ? "pending" : "confirmed")} className="rounded-full bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700">
                  {st === "confirmed" ? t.unconfirm : t.confirm}
                </button>
                <a href={`tel:${r.phone.replace(/\s/g, "")}`} className={pill(false)}>{t.call}</a>
                <a href={`https://wa.me/${waNumber(r.phone)}`} target="_blank" rel="noopener noreferrer" className={pill(false)}>{t.wa}</a>
                <button type="button" onClick={() => remove(r.id)} className="rounded-full bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100">
                  {t.del}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
