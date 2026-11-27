import type { ComponentType, SVGProps } from "react";
import { useLang } from "../lang";
import { SERVICE_IDS, type ServiceId } from "../i18n";
import { ArrowIcon, BracesIcon, DropIcon, ImplantIcon, SmileIcon, ToothIcon } from "./Icons";

const ICONS: Record<ServiceId, ComponentType<SVGProps<SVGSVGElement>>> = {
  checkup: SmileIcon,
  whitening: DropIcon,
  fillings: ToothIcon,
  ortho: BracesIcon,
  implants: ImplantIcon,
};
const TONES: Record<ServiceId, string> = {
  checkup: "bg-teal-100 text-teal-700",
  whitening: "bg-sky-100 text-sky-700",
  fillings: "bg-emerald-100 text-emerald-700",
  ortho: "bg-cyan-100 text-cyan-700",
  implants: "bg-indigo-100 text-indigo-700",
};

export function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="text-sm font-bold uppercase tracking-wider text-teal-600">{eyebrow}</span>
      <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h2>
      <p className="mt-4 text-lg text-slate-600">{text}</p>
    </div>
  );
}

export function Services({ onPick }: { onPick: (id: ServiceId) => void }) {
  const { t } = useLang();
  return (
    <section id="services" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead eyebrow={t.services.eyebrow} title={t.services.title} text={t.services.text} />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_IDS.map((id) => {
            const Icon = ICONS[id];
            const s = t.services.items[id];
            return (
              <li key={id} className="group flex flex-col rounded-3xl border border-slate-200 bg-slate-50/50 p-7 transition hover:-translate-y-1 hover:border-teal-200 hover:bg-white hover:shadow-xl hover:shadow-teal-900/5">
                <span className={`grid h-14 w-14 place-items-center rounded-2xl ${TONES[id]}`}>
                  <Icon width={28} height={28} />
                </span>
                <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 flex-1 text-slate-600">{s.desc}</p>
                <a
                  href="#booking"
                  onClick={() => onPick(id)}
                  className="mt-5 inline-flex items-center gap-2 font-bold text-teal-700 hover:text-teal-900"
                >
                  {t.services.bookThis}
                  <ArrowIcon width={18} height={18} className="transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </a>
              </li>
            );
          })}
          <li className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-teal-600 to-sky-600 p-7 text-white">
            <p className="text-2xl font-extrabold">{t.hero.title}</p>
            <a href="#booking" className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-teal-700 hover:bg-teal-50">
              {t.hero.book}
              <ArrowIcon width={18} height={18} className="rtl:rotate-180" />
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
