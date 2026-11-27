import { useState } from "react";
import { useLang } from "../lang";
import { CLINIC } from "../i18n";
import { LangSwitcher } from "./LangSwitcher";
import { CloseIcon, MenuIcon, PhoneIcon, ToothIcon } from "./Icons";

export function Header() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "#home", label: t.nav.home },
    { href: "#services", label: t.nav.services },
    { href: "#booking", label: t.nav.booking },
    { href: "#contact", label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-white"
      >
        {t.skip}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#home" className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-sm">
            <ToothIcon width={22} height={22} />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[0.95rem] font-bold text-slate-900">{t.clinicName}</span>
            <span className="hidden truncate text-xs text-slate-500 sm:block" lang={t.clinicSub.match(/[a-z]/i) ? "fr" : "ar"}>
              {t.clinicSub}
            </span>
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-700">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitcher />
          <a
            href={`tel:${CLINIC.phoneTel}`}
            className="hidden items-center gap-2 rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 md:inline-flex"
          >
            <PhoneIcon width={16} height={16} />
            <span dir="ltr">{CLINIC.phoneDisplay}</span>
          </a>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={t.menu}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 lg:hidden">
          <ul className="space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-semibold text-slate-700 hover:bg-teal-50">
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a href={`tel:${CLINIC.phoneTel}`} className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white">
                <PhoneIcon width={18} height={18} />
                <span dir="ltr">{CLINIC.phoneDisplay}</span>
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
