import { useLang } from "../lang";
import type { ServiceId } from "../i18n";
import type { BookingsApi } from "../lib/useBookings";
import { BookingForm } from "./BookingForm";
import { SectionHead } from "./Services";

export function BookingSection({ api, presetService }: { api: BookingsApi; presetService: ServiceId | "" }) {
  const { t } = useLang();

  return (
    <section id="booking" className="bg-gradient-to-b from-mint-50 to-sky-50 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHead eyebrow={t.booking.eyebrow} title={t.booking.title} text={t.booking.text} />

        <div className="mt-8">
          <div className="mx-auto max-w-3xl">
            <BookingForm
              bookings={api.bookings}
              presetService={presetService}
              onSubmit={api.add}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
