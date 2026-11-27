import { useState } from "react";
import { useLang } from "../lang";
import type { ServiceId } from "../i18n";
import type { BookingsApi } from "../lib/useBookings";
import { cn } from "../utils/cn";
import { BookingForm } from "./BookingForm";
import { Registry } from "./Registry";
import { SectionHead } from "./Services";

export function BookingSection({ api, presetService }: { api: BookingsApi; presetService: ServiceId | "" }) {
  const { t } = useLang();
  const [tab, setTab] = useState<"book" | "registry">("book");

  const tabs = [
    { id: "book" as const, label: t.booking.tabBook },
    { id: "registry" as const, label: `${t.booking.tabRegistry} (${api.bookings.length})` },
  ];

  return (
    <section id="booking" className="bg-gradient-to-b from-mint-50 to-sky-50 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHead eyebrow={t.booking.eyebrow} title={t.booking.title} text={t.booking.text} />

        <div role="tablist" aria-label={t.booking.eyebrow} className="mx-auto mt-10 flex w-fit max-w-full rounded-full bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
          {tabs.map((x) => (
            <button
              key={x.id}
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={tab === x.id}
              aria-controls={`panel-${x.id}`}
              type="button"
              onClick={() => setTab(x.id)}
              className={cn(
                "rounded-full px-4 py-2.5 text-sm font-bold transition sm:px-6",
                tab === x.id ? "bg-teal-600 text-white shadow" : "text-slate-600 hover:text-teal-700"
              )}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          <div role="tabpanel" id="panel-book" aria-labelledby="tab-book" hidden={tab !== "book"} className="mx-auto max-w-3xl">
            <BookingForm
              bookings={api.bookings}
              presetService={presetService}
              onSubmit={api.add}
              onViewRegistry={() => setTab("registry")}
            />
          </div>
          <div role="tabpanel" id="panel-registry" aria-labelledby="tab-registry" hidden={tab !== "registry"}>
            <Registry api={api} />
          </div>
        </div>
      </div>
    </section>
  );
}
