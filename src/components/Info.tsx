import { useLang } from "../lang";
import { CLINIC } from "../i18n";
import { HOURS } from "../lib/schedule";
import { cn } from "../utils/cn";
import { ArrowIcon, ClockIcon, PhoneIcon, PinIcon, ToothIcon, WhatsappIcon } from "./Icons";
import { SectionHead } from "./Services";

export function Info() {
  const { t, lang } = useLang();
  const i = t.info;
  const today = new Date().getDay();
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(CLINIC.plusCode + " Aïn Bénian")}&hl=${lang}&z=16&output=embed`;

  // Display the schedule in a Saturday-first order.
  const order = [6, 0, 1, 2, 3, 4, 5];

  return (
    <section id="contact" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead eyebrow={i.eyebrow} title={i.title} text={i.text} />

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {/* Left: details + hours */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white">
                  <ToothIcon width={24} height={24} />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold">{t.clinicName}</h3>
                  <p className="text-sm text-slate-500" lang={lang === "ar" ? "fr" : "ar"}>{t.clinicSub}</p>
                </div>
              </div>

              <ul className="mt-6 space-y-5">
                <li className="flex gap-4">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700"><PinIcon width={20} height={20} /></span>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">{i.addressLabel}</p>
                    <p className="font-bold text-slate-900">{t.address}</p>
                    <p className="text-sm text-slate-600" lang={lang === "ar" ? "fr" : "ar"}>
                      {lang === "ar" ? "RW24+F93, Aïn Bénian" : "RW24+F93، عين بنيان"}
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-700"><PhoneIcon width={20} height={20} /></span>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">{i.phoneLabel}</p>
                    <a href={`tel:${CLINIC.phoneTel}`} dir="ltr" className="inline-block text-xl font-extrabold text-teal-700 hover:text-teal-900">
                      {CLINIC.phoneDisplay}
                    </a>
                  </div>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <a href={`tel:${CLINIC.phoneTel}`} className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-5 py-2.5 font-bold text-white hover:bg-teal-700">
                  <PhoneIcon width={18} height={18} />
                  {i.call}
                </a>
                <a href={`https://wa.me/${CLINIC.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700">
                  <WhatsappIcon width={18} height={18} />
                  {i.whatsapp}
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 p-6 sm:p-8">
              <h3 className="flex items-center gap-3 text-lg font-extrabold">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-mint-100 text-teal-700"><ClockIcon width={20} height={20} /></span>
                {i.hoursTitle}
              </h3>
              <table className="mt-5 w-full text-start">
                <caption className="sr-only">{i.hoursTitle}</caption>
                <tbody className="divide-y divide-slate-100">
                  {order.map((d) => {
                    const h = HOURS[d];
                    const isToday = d === today;
                    return (
                      <tr key={d} className={cn(isToday && "bg-teal-50/70")}>
                        <th scope="row" className={cn("px-3 py-2.5 text-start font-semibold", isToday ? "text-teal-800" : "text-slate-700")}>
                          {i.days[d]}
                          {isToday && <span className="ms-2 rounded-full bg-teal-600 px-2 py-0.5 text-[0.7rem] font-bold text-white">{i.today}</span>}
                        </th>
                        <td className={cn("px-3 py-2.5 text-end font-bold", h ? "text-slate-900" : "text-rose-700")}>
                          {h ? <span dir="ltr">{h.open} – {h.close}</span> : i.closed}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <ul className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <li className="flex justify-between"><span>{i.groups.satWed}</span><span dir="ltr" className="font-bold">08:00 – 17:00</span></li>
                <li className="flex justify-between"><span>{i.groups.thu}</span><span dir="ltr" className="font-bold">09:00 – 17:00</span></li>
                <li className="flex justify-between"><span>{i.groups.fri}</span><span className="font-bold text-rose-700">{i.closed}</span></li>
              </ul>
            </div>
          </div>

          {/* Right: map */}
          <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/60">
            <div className="relative min-h-[320px] flex-1 bg-gradient-to-br from-sky-100 via-mint-100 to-teal-100">
              <div aria-hidden className="absolute inset-0 grid place-items-center text-teal-700/40">
                <PinIcon width={72} height={72} />
              </div>
              <iframe
                title={i.mapTitle}
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-extrabold text-slate-900">{t.clinicName}</p>
                <p className="text-sm text-slate-600">{t.address}</p>
              </div>
              <a
                href={CLINIC.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-600 px-6 py-3 font-bold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700"
              >
                <PinIcon width={18} height={18} />
                {i.directions}
                <ArrowIcon width={16} height={16} className="rtl:rotate-180" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
