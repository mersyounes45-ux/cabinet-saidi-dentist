import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useLang } from "../lang";
import { CLINIC, SERVICE_IDS, type ServiceId } from "../i18n";
import { isFriday, parseISODate, slotsForDate, todayISO } from "../lib/schedule";
import type { Booking } from "../lib/bookings";
import { cn } from "../utils/cn";
import { CheckIcon, WhatsappIcon } from "./Icons";

interface Props {
  bookings: Booking[];
  presetService: ServiceId | "";
  onSubmit: (data: Omit<Booking, "id" | "status" | "createdAt">) => Promise<Booking>;
  onViewRegistry: () => void;
}

type Errors = Partial<Record<"name" | "phone" | "service" | "date" | "time" | "form", string>>;

const PHONE_RE = /^(?:\+213|00213|0)[567]\d{8}$/;

export function formatDate(iso: string, lang: "ar" | "fr") {
  const d = parseISODate(iso);
  if (!d) return iso;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ-u-nu-latn" : "fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

const field =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/15";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-slate-800">
        {label}
        {hint && <span className="ms-2 text-xs font-medium text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function BookingForm({ bookings, presetService, onSubmit, onViewRegistry }: Props) {
  const { t, lang } = useLang();
  const e = t.booking.errors;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState<string>("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);

  useEffect(() => {
    if (presetService) {
      setService(presetService);
      setDone(null);
    }
  }, [presetService]);

  const today = todayISO();

  const slots = useMemo(() => slotsForDate(date), [date]);
  const taken = useMemo(
    () => new Set(bookings.filter((b) => b.date === date).map((b) => b.time)),
    [bookings, date]
  );

  // Reset the time if it's no longer valid for the chosen date.
  useEffect(() => {
    if (time && (!slots.includes(time) || taken.has(time))) setTime("");
  }, [slots, taken, time]);

  const dateError = (v: string): string | undefined => {
    if (!v) return e.dateRequired;
    if (!parseISODate(v)) return e.dateRequired;
    if (v < today) return e.datePast;
    if (isFriday(v)) return e.dateFriday;
    return undefined;
  };

  const validate = (): Errors => {
    const out: Errors = {};
    if (name.trim().length < 3) out.name = e.name;
    if (!PHONE_RE.test(phone.replace(/[\s.\-()]/g, ""))) out.phone = e.phone;
    if (!SERVICE_IDS.includes(service as ServiceId)) out.service = e.service;
    const de = dateError(date);
    if (de) out.date = de;
    if (!time || !slots.includes(time) || taken.has(time)) out.time = e.time;
    return out;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) {
      const first = Object.keys(v)[0];
      document.getElementById(`bk-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const b = await onSubmit({ name: name.trim(), phone: phone.trim(), service, date, time, notes: notes.trim() });
      setDone(b);
      setName(""); setPhone(""); setService(""); setDate(""); setTime(""); setNotes("");
    } catch {
      setErrors({ form: e.submit });
    } finally {
      setBusy(false);
    }
  };

  const cls = (k: keyof Errors) => cn(field, errors[k] ? "border-rose-400" : "border-slate-300");
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `bk-${k}-err` : undefined });

  if (done) {
    const sName = t.services.items[done.service as ServiceId]?.title ?? done.service;
    const msg = t.booking.waMessage(done.name, sName, formatDate(done.date, lang), done.time);
    return (
      <div role="status" className="animate-fade-up rounded-3xl bg-white p-8 text-center shadow-xl shadow-teal-900/5 ring-1 ring-slate-200 sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckIcon width={32} height={32} strokeWidth={2.5} />
        </span>
        <h3 className="mt-5 text-2xl font-extrabold">{t.booking.success.title}</h3>
        <p className="mt-2 text-slate-600">{t.booking.success.text}</p>
        <dl className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl bg-slate-50 p-5 text-start text-sm">
          {[
            [t.booking.name, done.name],
            [t.booking.service, sName],
            [t.booking.date, formatDate(done.date, lang)],
            [t.booking.time, done.time],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="font-semibold text-slate-500">{k}</dt>
              <dd className="font-bold text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={`https://wa.me/${CLINIC.whatsapp}?text=${encodeURIComponent(msg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
          >
            <WhatsappIcon width={20} height={20} />
            {t.booking.success.confirmWa}
          </a>
          <button type="button" onClick={onViewRegistry} className="rounded-full bg-white px-5 py-3 font-bold text-slate-800 ring-1 ring-slate-300 hover:ring-teal-400">
            {t.booking.success.viewRegistry}
          </button>
          <button type="button" onClick={() => setDone(null)} className="rounded-full bg-teal-600 px-5 py-3 font-bold text-white hover:bg-teal-700">
            {t.booking.success.another}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-white p-6 shadow-xl shadow-teal-900/5 ring-1 ring-slate-200 sm:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="bk-name" label={t.booking.name} error={errors.name}>
          <input id="bk-name" className={cls("name")} value={name} onChange={(x) => setName(x.target.value)} placeholder={t.booking.namePh} autoComplete="name" {...aria("name")} />
        </Field>
        <Field id="bk-phone" label={t.booking.phone} error={errors.phone}>
          <input id="bk-phone" dir="ltr" type="tel" inputMode="tel" className={cn(cls("phone"), lang === "ar" && "text-end")} value={phone} onChange={(x) => setPhone(x.target.value)} placeholder={t.booking.phonePh} autoComplete="tel" {...aria("phone")} />
        </Field>
        <div className="sm:col-span-2">
          <Field id="bk-service" label={t.booking.service} error={errors.service}>
            <select id="bk-service" className={cls("service")} value={service} onChange={(x) => setService(x.target.value)} {...aria("service")}>
              <option value="">{t.booking.servicePh}</option>
              {SERVICE_IDS.map((id) => (
                <option key={id} value={id}>{t.services.items[id].title}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="bk-date" label={t.booking.date} error={errors.date}>
          <input
            id="bk-date"
            type="date"
            min={today}
            className={cls("date")}
            value={date}
            onChange={(x) => {
              const v = x.target.value;
              setDate(v);
              setErrors((p) => ({ ...p, date: v ? dateError(v) : undefined }));
            }}
            {...aria("date")}
          />
          <p className="mt-1.5 text-xs font-medium text-slate-500">{t.booking.hoursHint}</p>
        </Field>
        <Field id="bk-time" label={t.booking.time} error={errors.time}>
          <select id="bk-time" className={cls("time")} value={time} onChange={(x) => setTime(x.target.value)} disabled={!slots.length} {...aria("time")}>
            <option value="">{date && !isFriday(date) ? t.booking.timePh : t.booking.pickDateFirst}</option>
            {slots.map((s) => (
              <option key={s} value={s} disabled={taken.has(s)}>
                {s}{taken.has(s) ? ` — ${t.booking.taken}` : ""}
              </option>
            ))}
          </select>
          {date && !isFriday(date) && date >= today && slots.length === 0 && (
            <p className="mt-1.5 text-sm font-semibold text-amber-700">{t.booking.noSlots}</p>
          )}
        </Field>
        <div className="sm:col-span-2">
          <Field id="bk-notes" label={t.booking.notes}>
            <textarea id="bk-notes" rows={3} className={cn(field, "border-slate-300")} value={notes} onChange={(x) => setNotes(x.target.value)} placeholder={t.booking.notesPh} maxLength={500} />
          </Field>
        </div>
      </div>

      {errors.form && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{errors.form}</p>}

      <button
        type="submit"
        disabled={busy}
        className="mt-7 w-full rounded-full bg-teal-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-teal-600/25 transition hover:bg-teal-700 disabled:opacity-60"
      >
        {busy ? t.booking.submitting : t.booking.submit}
      </button>
    </form>
  );
}
