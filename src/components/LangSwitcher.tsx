import { useLang } from "../lang";
import { cn } from "../utils/cn";

export function LangSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useLang();
  const opts = [
    { id: "ar" as const, label: "العربية", l: "ar" },
    { id: "fr" as const, label: "Français", l: "fr" },
  ];
  return (
    <div
      role="group"
      aria-label={t.langLabel}
      className={cn(
        "inline-flex rounded-full p-1 text-sm font-semibold",
        dark ? "bg-white/10" : "bg-slate-100 ring-1 ring-slate-200"
      )}
    >
      {opts.map((o) => {
        const active = lang === o.id;
        return (
          <button
            key={o.id}
            type="button"
            lang={o.l}
            aria-pressed={active}
            onClick={() => setLang(o.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 leading-none transition",
              o.id === "ar" ? "font-['Cairo']" : "font-['Plus_Jakarta_Sans']",
              active
                ? "bg-teal-600 text-white shadow-sm"
                : dark
                ? "text-slate-200 hover:text-white"
                : "text-slate-600 hover:text-teal-700"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
