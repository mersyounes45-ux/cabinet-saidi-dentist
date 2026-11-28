import { useEffect, useState } from "react";
import { useLang } from "../lang";
import type { ServiceId } from "../i18n";
import type { BookingsApi } from "../lib/useBookings";
import { BookingForm } from "./BookingForm";
import { AdminPage } from "./AdminPage";
import { SectionHead } from "./Services";

const isAdminHash = () => typeof window !== "undefined" && window.location.hash === "#admin";

export function BookingSection({ api, presetService }: { api: BookingsApi; presetService: ServiceId | "" }) {
  const { t } = useLang();
  const [admin, setAdmin] = useState(isAdminHash);

  useEffect(() => {
    const goto = () => document.getElementById("booking")?.scrollIntoView();
    const onHash = () => {
      const a = isAdminHash();
      setAdmin(a);
      if (a) setTimeout(goto, 50);
    };
    window.addEventListener("hashchange", onHash);
    if (isAdminHash()) setTimeout(goto, 400);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <section id="booking" className="bg-gradient-to-b from-mint-50 to-sky-50 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {admin ? (
          <AdminPage />
        ) : (
          <>
            <SectionHead eyebrow={t.booking.eyebrow} title={t.booking.title} text={t.booking.text} />
            <div className="mx-auto mt-10 max-w-3xl [&_.flex-wrap>button:first-of-type]:hidden">
              <BookingForm
                bookings={api.bookings}
                presetService={presetService}
                onSubmit={api.add}
                onViewRegistry={() => {}}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
