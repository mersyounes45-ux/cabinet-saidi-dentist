import { useMemo, useState } from "react";
import { useLang } from "../lang";
import { CLINIC, type ServiceId } from "../i18n";
import { isRemote, type Booking, type BookingStatus } from "../lib/bookings";
import type { BookingsApi } from "../lib/useBookings";
import { cn } from "../utils/cn";
import { formatDate } from "./BookingForm";
import { CheckIcon, PhoneIcon, SearchIcon, TrashIcon, WhatsappIcon } from "./Icons";

function StatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useLang();
  const ok = status === "confirmed";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>
      <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-500" : "bg-amber-500")} />
      {ok ? t.registry.confirmed : t.registry.pending}
    </span>
  );
}

export function Registry({ api }: { api: BookingsApi }) {
  const { t, lang } = useLang();
  const r = t.registry;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");

  const svc = (id: string) => t.services.items[id as ServiceId]?.title ?? id;

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/\s/g, "");
    return api.bookings
      .filter((b) => filter === "all" || b.status === filter)
      .filter(
        (b) =>
          !s ||
          [b.name, b.phone, svc(b.service), b.date, b.time].some((v) => v.toLowerCase().replace(/\s/g, "").includes(s))
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.bookings, q, filter, lang]);

  const counts = {
    all: api.bookings.length,
    pending: api.bookings.filter((b) => b.status === "pending").length,
    confirmed: api.bookings.filter((b) => b.status === "confirmed").length,
  };

  const tel = (p: string) => p.replace(/[^\d+]/g, "");
  const wa = (b: Booking) => {
    let n = tel(b.phone);
    if (n.startsWith("0")) n = "213" + n.slice(1);
    return `https://wa.me/${n.replace("+", "")}`;
  };

  const actions = (b: Booking) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => api.setStatus(b.id, b.status === "confirmed" ? "pending" : "confirmed")}
        className="rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
      >
        {b.status === "confirmed" ? r.unconfirm : r.confirm}
      </button>
      <a href={`tel:${tel(b.phone)}`} aria-label={`${r.call} ${b.name}`} title={r.call} className="grid h-8 w-8 place-items-center rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100">
        <PhoneIcon width={16} height={16} />
      </a>
      <a href={wa(b)} target="_blank" rel="noopener noreferrer" aria-label={`${r.whatsapp} ${b.name}`} title={r.whatsapp} className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
        <WhatsappIcon width={16} height={16} />
      </a>
      <button type="button" onClick={() => api.remove(b.id)} aria-label={`${r.remove} ${b.name}`} title={r.remove} className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100">
        <TrashIcon width={16} height={16} />
      </button>
    </div>
  );

  return (
    <div className="rounded-3xl bg-white p-5 shadow-xl shadow-teal-900/5 ring-1 ring-slate-200 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold">{r.title}</h3>
          <p className="text-sm text-slate-500">{r.sub}</p>
        </div>
        <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold", isRemote ? "bg-emerald-50 text-emerald-800" : "bg-sky-50 text-sky-800")}>
          <span className={cn("h-2 w-2 rounded-full", isRemote ? "bg-emerald-500" : "bg-sky-500")} />
          {isRemote ? r.modeRemote : r.modeLocal}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <SearchIcon width={18} height={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={r.search}
            aria-label={r.search}
            className="w-full rounded-xl border border-slate-300 bg-white py-3 ps-10 pe-4 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/15"
          />
        </div>
        <div role="group" aria-label={r.cols.status} className="flex flex-wrap gap-2">
          {(["all", "pending", "confirmed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-bold ring-1 transition",
                filter === f ? "bg-teal-600 text-white ring-teal-600" : "bg-white text-slate-700 ring-slate-300 hover:ring-teal-400"
              )}
            >
              {r[f]} <span className="opacity-70">({counts[f]})</span>
            </button>
          ))}
        </div>
      </div>

      {api.loading ? (
        <p className="py-12 text-center text-slate-500">{r.loading}</p>
      ) : rows.length === 0 ? (
        <p className="py-12 text-center font-semibold text-slate-500">{r.empty}</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-5 hidden overflow-x-auto rounded-2xl ring-1 ring-slate-200 md:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-start text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  {(["name", "phone", "service", "date", "time", "status", "actions"] as const).map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 text-start">{r.cols[c]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {b.name}
                      {b.notes && <p className="max-w-[12rem] truncate text-xs font-normal text-slate-500" title={b.notes}>{b.notes}</p>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" dir="ltr">{b.phone}</td>
                    <td className="px-4 py-3">{svc(b.service)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.date, lang)}</td>
                    <td className="px-4 py-3 font-semibold" dir="ltr">{b.time}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3">{actions(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="mt-5 space-y-3 md:hidden">
            {rows.map((b) => (
              <li key={b.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{b.name}</p>
                    <p className="text-sm text-slate-500" dir="ltr">{b.phone}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-3 text-sm font-semibold text-teal-800">{svc(b.service)}</p>
                <p className="text-sm text-slate-600">
                  {formatDate(b.date, lang)} · <span dir="ltr">{b.time}</span>
                </p>
                {b.notes && <p className="mt-1 text-xs text-slate-500">{r.notes}: {b.notes}</p>}
                <div className="mt-3">{actions(b)}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-600">
          <CheckIcon width={16} height={16} className="text-teal-600" />
          {r.total}: {counts.all}
        </p>
        <div className="flex flex-wrap gap-2">
          <a href={`tel:${CLINIC.phoneTel}`} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700">
            <PhoneIcon width={16} height={16} />
            <span dir="ltr">{CLINIC.phoneDisplay}</span>
          </a>
          <a href={`https://wa.me/${CLINIC.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
            <WhatsappIcon width={16} height={16} />
            {r.whatsapp}
          </a>
          {!isRemote && (
            <button type="button" onClick={api.reset} className="rounded-full px-4 py-2 text-sm font-bold text-slate-600 ring-1 ring-slate-300 hover:ring-teal-400">
              {r.reset}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
