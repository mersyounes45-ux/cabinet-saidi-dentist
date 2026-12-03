import { useState, useEffect, useContext, createContext } from "react";

const supabaseUrl =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY || "";

type LangCode = "fr" | "ar";

interface LangContextValue {
  lang?: LangCode;
  language?: LangCode;
  locale?: LangCode;
}

const FallbackLangContext = createContext<LangContextValue>({});

const TIME_SLOTS = [
  { value: "08:30 - 09:30", ar: "08:30 - 09:30 (الفترة الصباحية)", fr: "08h30 - 09h30 (Matin)" },
  { value: "09:30 - 10:30", ar: "09:30 - 10:30 (الفترة الصباحية)", fr: "09h30 - 10h30 (Matin)" },
  { value: "10:30 - 12:00", ar: "10:30 - 12:00 (الفترة الصباحية)", fr: "10h30 - 12h00 (Matin)" },
  { value: "13:30 - 14:45", ar: "13:30 - 14:45 (الفترة المسائية)", fr: "13h30 - 14h45 (Après-midi)" },
  { value: "14:45 - 16:00", ar: "14:45 - 16:00 (الفترة المسائية)", fr: "14h45 - 16h00 (Après-midi)" },
  { value: "16:00 - 17:00", ar: "16:00 - 17:00 (الفترة المسائية)", fr: "16h00 - 17h00 (Après-midi)" },
];

const SERVICES = [
  { value: "فحص واستشارة", ar: "فحص واستشارة", fr: "Consultation & bilan" },
  { value: "علاج التسوس والحشوات", ar: "علاج التسوس والحشوات", fr: "Soins & caries" },
  { value: "تنظيف وتبييض الأسنان", ar: "تنظيف وتبييض الأسنان", fr: "Détartrage & blanchiment" },
  { value: "علاج العصب والجذور", ar: "علاج العصب والجذور", fr: "Traitement canalaire" },
  { value: "زراعة وتركيب الأسنان", ar: "زراعة وتركيب الأسنان", fr: "Implantologie & prothèse" },
];

const TEXTS = {
  fr: {
    title: "Prendre rendez-vous au cabinet",
    subtitle:
      "Choisissez la date et le créneau souhaités ; notre secrétariat confirmera votre rendez-vous selon les disponibilités du praticien.",
    hoursHint: "Matin : 08h30–12h00 · Après-midi : 13h30–17h00",
    fullName: "Nom complet",
    fullNamePlaceholder: "Ex. : Youssef Benali",
    phone: "Numéro de téléphone",
    phonePlaceholder: "0550 00 00 00",
    preferredDate: "Date souhaitée",
    timeSlot: "Créneau horaire",
    chooseSlot: "Choisir un créneau",
    checkingSlots: "Vérification des créneaux...",
    bookedBadge: "Déjà réservé",
    alreadyBookedWarning:
      "Ce créneau est déjà réservé à cette date. Veuillez choisir un autre horaire.",
    service: "Type de soin / Service",
    notes: "Remarques (facultatif)",
    notesPlaceholder: "Précisez le motif de la visite ou toute information utile...",
    submit: "Confirmer la demande",
    submitting: "Envoi en cours...",
    missingFields:
      "Veuillez renseigner le nom complet, le téléphone, la date souhaitée et le créneau horaire.",
    missingDb: "Configuration de la base de données incomplète.",
    success:
      "Votre demande a bien été enregistrée. Notre équipe vous contactera pour confirmer le créneau.",
    errorPrefix: "Envoi impossible pour le moment : ",
    unexpectedError: "Une erreur inattendue est survenue lors de l'envoi de la demande.",
  },
  ar: {
    title: "حجز موعد في العيادة",
    subtitle:
      "اختر التاريخ والوقت المناسب؛ وسيقوم مكتب الاستقبال بتأكيد الموعد حسب جاهزية الطبيب والحالة.",
    hoursHint: "الفترة الصباحية: 08:30–12:00 · الفترة المسائية: 13:30–17:00",
    fullName: "الاسم الكامل",
    fullNamePlaceholder: "مثال: يوسف بن علي",
    phone: "رقم الهاتف",
    phonePlaceholder: "0550 00 00 00",
    preferredDate: "التاريخ المفضل",
    timeSlot: "الوقت / الفترة المفضلة",
    chooseSlot: "اختر وقتاً مناسباً",
    checkingSlots: "جاري التحقق من الأوقات...",
    bookedBadge: "محجوز سابقاً",
    alreadyBookedWarning: "هذا الوقت محجوز سابقاً في هذا التاريخ، يرجى اختيار وقت آخر.",
    service: "نوع العلاج / الخدمة",
    notes: "ملاحظات إضافية (اختياري)",
    notesPlaceholder: "اذكر وصف الحالة أو أي ملاحظات تفيد الطبيب والسكرتيرة...",
    submit: "تأكيد طلب الموعد",
    submitting: "جاري إرسال الطلب...",
    missingFields: "يرجى ملء الاسم الكامل ورقم الهاتف والتاريخ المفضل والوقت.",
    missingDb: "إعدادات قاعدة البيانات غير مكتملة حالياً.",
    success: "تم تسجيل طلب الموعد بنجاح، وسيتم التواصل معك لتأكيد الوقت المناسب.",
    errorPrefix: "تعذر إرسال طلب الحجز حالياً: ",
    unexpectedError: "حدث خطأ غير متوقع أثناء إرسال الطلب.",
  },
};

interface AppointmentRow {
  preferred_time?: string | null;
  notes?: string | null;
  status?: string | null;
}

function extractBookedSlots(rows: AppointmentRow[]): string[] {
  const booked = new Set<string>();
  for (const row of rows) {
    if (row.status === "cancelled") continue;

    if (row.preferred_time && TIME_SLOTS.some((s) => s.value === row.preferred_time)) {
      booked.add(row.preferred_time);
    }

    if (row.notes) {
      for (const slot of TIME_SLOTS) {
        if (row.notes.includes(slot.value)) {
          booked.add(slot.value);
        }
      }
    }
  }
  return Array.from(booked);
}

export function BookingSection() {
  const ctx = useContext(FallbackLangContext);
  const propOrContextLang: LangCode | undefined =
    ctx.lang === "ar" || ctx.language === "ar" || ctx.locale === "ar"
      ? "ar"
      : ctx.lang === "fr" || ctx.language === "fr" || ctx.locale === "fr"
      ? "fr"
      : undefined;

  const [lang, setLang] = useState<LangCode>(propOrContextLang ?? "ar");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState(SERVICES[0].value);
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [checkingSlots, setCheckingSlots] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (propOrContextLang) {
      setLang(propOrContextLang);
      return;
    }
    const htmlLang = document.documentElement.lang?.toLowerCase();
    const htmlDir = document.documentElement.dir?.toLowerCase();
    if (htmlLang?.startsWith("ar") || htmlDir === "rtl") {
      setLang("ar");
    } else if (htmlLang?.startsWith("fr")) {
      setLang("fr");
    }
  }, [propOrContextLang]);

  useEffect(() => {
    let active = true;

    async function fetchBookedSlots() {
      if (!preferredDate || !supabaseUrl || !supabaseAnonKey) {
        if (active) {
          setBookedSlots([]);
          setCheckingSlots(false);
        }
        return;
      }

      setCheckingSlots(true);
      try {
        const base = supabaseUrl.replace(/\/$/, "");
        const primaryUrl = `${base}/rest/v1/appointments?select=preferred_time,notes,status&preferred_date=eq.${encodeURIComponent(
          preferredDate
        )}`;

        let res = await fetch(primaryUrl, {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
        });

        if (!res.ok && res.status >= 400 && res.status < 500) {
          const fallbackUrl = `${base}/rest/v1/appointments?select=notes,status&preferred_date=eq.${encodeURIComponent(
            preferredDate
          )}`;
          res = await fetch(fallbackUrl, {
            headers: {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${supabaseAnonKey}`,
            },
          });
        }

        if (res.ok && active) {
          const rows = (await res.json()) as AppointmentRow[];
          const taken = extractBookedSlots(rows);
          setBookedSlots(taken);
          setTimeSlot((prev) => (prev && taken.includes(prev) ? "" : prev));
        } else if (active) {
          setBookedSlots([]);
        }
      } catch {
        if (active) {
          setBookedSlots([]);
        }
      } finally {
        if (active) {
          setCheckingSlots(false);
        }
      }
    }

    fetchBookedSlots();

    return () => {
      active = false;
    };
  }, [preferredDate]);

  const t = TEXTS[lang];
  const isRtl = lang === "ar";
  const isSelectedSlotBooked = Boolean(timeSlot && bookedSlots.includes(timeSlot));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!fullName.trim() || !phone.trim() || !preferredDate || !timeSlot) {
      setErrorMsg(t.missingFields);
      return;
    }

    if (bookedSlots.includes(timeSlot)) {
      setErrorMsg(t.alreadyBookedWarning);
      return;
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      setErrorMsg(t.missingDb);
      return;
    }

    const combinedNotes = [`Créneau/الوقت: ${timeSlot}`, notes.trim() || null]
      .filter(Boolean)
      .join(" | ");

    setLoading(true);
    try {
      const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/appointments`;
      const payload = {
        full_name: fullName.trim(),
        phone: phone.trim(),
        service,
        preferred_date: preferredDate,
        preferred_time: timeSlot,
        notes: combinedNotes,
        status: "pending",
      };

      let res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify([payload]),
      });

      if (!res.ok && res.status >= 400 && res.status < 500) {
        const { preferred_time: _omit, ...fallbackPayload } = payload;
        res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
            Prefer: "return=minimal",
          },
          body: JSON.stringify([fallbackPayload]),
        });
      }

      if (!res.ok) {
        const errText = await res.text();
        setErrorMsg(t.errorPrefix + (errText || res.statusText));
      } else {
        setSuccessMsg(t.success);
        setBookedSlots((prev) => (prev.includes(timeSlot) ? prev : [...prev, timeSlot]));
        setFullName("");
        setPhone("");
        setPreferredDate("");
        setTimeSlot("");
        setNotes("");
      }
    } catch {
      setErrorMsg(t.unexpectedError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="booking"
      dir={isRtl ? "rtl" : "ltr"}
      className="py-16 bg-slate-50 border-t border-slate-200"
    >
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-2xl font-bold text-slate-900">{t.title}</h2>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                  lang === "ar" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLang("fr")}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                  lang === "fr" ? "bg-white text-teal-700 shadow-xs" : "text-slate-600"
                }`}
              >
                Français
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-6">{t.subtitle}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.fullName}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.fullNamePlaceholder}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.phone}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.phonePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.preferredDate}
                </label>
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <p className="mt-1 text-xs text-slate-500">{t.hoursHint}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.timeSlot}
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">{checkingSlots ? t.checkingSlots : t.chooseSlot}</option>
                  {TIME_SLOTS.map((slot) => {
                    const isBooked = bookedSlots.includes(slot.value);
                    const label = lang === "ar" ? slot.ar : slot.fr;
                    return (
                      <option key={slot.value} value={slot.value} disabled={isBooked}>
                        {isBooked ? `${label} — ${t.bookedBadge}` : label}
                      </option>
                    );
                  })}
                </select>
                {isSelectedSlotBooked && (
                  <p className="mt-1 text-xs text-amber-700">{t.alreadyBookedWarning}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.service}
                </label>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SERVICES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {lang === "ar" ? item.ar : item.fr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.notes}
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.notesPlaceholder}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || isSelectedSlotBooked}
              className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition"
            >
              {loading ? t.submitting : t.submit}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default BookingSection;
