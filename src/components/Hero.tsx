import { useEffect, useState } from "react";
import { useLang } from "../lang";
import { CLINIC } from "../i18n";
import { openStatus } from "../lib/schedule";
import { ArrowIcon, CalendarIcon, CheckIcon, ClockIcon, HeartIcon, PhoneIcon, PinIcon, ShieldIcon, SparkIcon, ToothIcon } from "./Icons";

export function Hero() {
  const { t, lang } = useLang();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const st = openStatus(now);

  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-mint-50">
      <div aria-hidden className="pointer-events-none absolute -top-32 -end-32 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -start-24 h-80 w-80 rounded-full bg-sky-200/40 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-teal-700 shadow-sm ring-1 ring-teal-100">
            <PinIcon width={16} height={16} />
            {t.hero.badge}
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem]">{t.hero.title}</h1>

          <p className="mt-3 text-lg font-bold text-teal-700">
            {t.clinicName}
            <span className="mx-2 text-slate-300">|</span>
            <span lang={lang === "ar" ? "fr" : "ar"} dir={lang === "ar" ? "ltr" : "rtl"}>{t.clinicSub}</span>
          </p>

          <p className="mt-5 max-w-xl text-lg text-slate-600">{t.hero.text}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#booking" className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-7 py-3.5 font-bold text-white shadow-lg shadow-teal-600/25 transition hover:-translate-y-0.5 hover:bg-teal-700">
              <CalendarIcon width={20} height={20} />
              {t.hero.book}
            </a>
            <a href="#contact" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-slate-800 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:ring-teal-300">
              {t.hero.hours}
              <ArrowIcon width={18} height={18} className="rtl:rotate-180" />
            </a>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-slate-700">
            {[HeartIcon, ShieldIcon, SparkIcon].map((Icon, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-mint-100 text-teal-700">
                  <Icon width={16} height={16} />
                </span>
                {t.hero.points[i]}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual card */}
        <div className="relative mx-auto w-full max-w-md animate-fade-up">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-500 via-teal-600 to-sky-600 p-8 text-white shadow-2xl shadow-teal-900/20">
            <div aria-hidden className="absolute -top-10 -end-10 h-44 w-44 rounded-full bg-white/10" />
            <div aria-hidden className="absolute -bottom-16 -start-8 h-48 w-48 rounded-full bg-white/10" />
            <div className="relative flex flex-col items-center py-4">
              <div className="animate-floaty grid h-36 w-36 place-items-center rounded-full bg-white/15 ring-8 ring-white/10">
                <ToothIcon width={80} height={80} strokeWidth={1.4} />
              </div>
              <p className="mt-6 text-center text-xl font-bold">{t.clinicName}</p>
              <p className="text-center text-sm text-teal-50" dir="ltr">{CLINIC.plusCode} · {t.city}</p>
            </div>

            <div className="relative mt-4 rounded-2xl bg-white p-4 text-slate-800 shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-sky-700">
                    <ClockIcon width={20} height={20} />
                  </span>
                  <div className="leading-snug">
                    <p className="text-xs font-semibold text-slate-500">{t.hero.todayHours}</p>
                    <p className="font-bold" dir="ltr">
                      {st.today ? `${st.today.open} – ${st.today.close}` : <span dir="auto">{t.hero.closedToday}</span>}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    st.open ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${st.open ? "bg-emerald-500" : "bg-slate-400"}`} />
                  {st.open ? t.hero.openNow : t.hero.closedNow}
                </span>
              </div>
            </div>

            <a href={`tel:${CLINIC.phoneTel}`} className="relative mt-3 flex items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 py-3 font-bold ring-1 ring-white/30 transition hover:bg-white/25">
              <PhoneIcon width={18} height={18} />
              <span>{t.hero.callUs}:</span>
              <span dir="ltr">{CLINIC.phoneDisplay}</span>
            </a>
          </div>

          <div className="absolute -bottom-5 -start-3 hidden items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-xl ring-1 ring-slate-100 sm:flex">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckIcon width={16} height={16} /></span>
            {t.hero.points[1]}
          </div>
        </div>
      </div>
    </section>
  );
}
