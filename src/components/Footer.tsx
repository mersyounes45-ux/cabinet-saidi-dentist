import { useLang } from "../lang";
import { CLINIC } from "../i18n";
import { LangSwitcher } from "./LangSwitcher";
import { PhoneIcon, PinIcon, ToothIcon } from "./Icons";

export function Footer() {
  const { t } = useLang();
  const links = [
    { href: "#home", label: t.nav.home },
    { href: "#services", label: t.nav.services },
    { href: "#booking", label: t.nav.booking },
    { href: "#contact", label: t.nav.contact },
  ];
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-500 text-white"><ToothIcon width={22} height={22} /></span>
            <div className="leading-tight">
              <p className="font-bold text-white">{t.clinicName}</p>
              <p className="text-xs text-slate-400">{t.clinicSub}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">{t.footer.summary}</p>
          <div className="mt-5"><LangSwitcher dark /></div>
        </div>

        <nav aria-label={t.footer.links}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">{t.footer.links}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {links.map((l) => (
              <li key={l.href}><a href={l.href} className="hover:text-teal-300">{l.label}</a></li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">{t.footer.contact}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center gap-2.5">
              <PhoneIcon width={18} height={18} className="text-teal-400" />
              <a href={`tel:${CLINIC.phoneTel}`} dir="ltr" className="font-semibold hover:text-teal-300">{CLINIC.phoneDisplay}</a>
            </li>
            <li className="flex items-start gap-2.5">
              <PinIcon width={18} height={18} className="mt-1 shrink-0 text-teal-400" />
              <span>{t.address}</span>
            </li>
            <li>
              <a href={CLINIC.mapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-300 underline-offset-4 hover:underline">
                {t.info.directions}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">{t.footer.hours}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="flex justify-between gap-3"><span>{t.info.groups.satWed}</span><span dir="ltr" className="font-semibold text-white">08:00–17:00</span></li>
            <li className="flex justify-between gap-3"><span>{t.info.groups.thu}</span><span dir="ltr" className="font-semibold text-white">09:00–17:00</span></li>
            <li className="flex justify-between gap-3"><span>{t.info.groups.fri}</span><span className="font-semibold text-rose-300">{t.info.closed}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-slate-400">
        <p>© {new Date().getFullYear()} {t.clinicName} · {t.footer.rights}</p>
        <p className="mt-1">{t.footer.demoNote}</p>
      </div>
    </footer>
  );
}
