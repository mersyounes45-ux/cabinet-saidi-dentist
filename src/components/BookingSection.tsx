import { useState, useEffect } from "react";

const supabaseUrl =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY || "";

// الحد المسموح به لعدد أرقام الهاتف (يمكن تغييره بسهولة)
const MAX_PHONE_DIGITS = 10;

type LangCode = "fr" | "ar";

// فترتان فقط: صباحية (08:30 - 12:00) ومسائية (13:00 - 17:00) بدون منع حجز الآخرين
const TIME_SLOTS = [
  {
    value: "08:30 - 12:00",
    ar: "الفترة الصباحية (08:30 - 12:00)",
    fr: "Matin (08h30 - 12h00)",
  },
  {
    value: "13:00 - 17:00",
    ar: "الفترة المسائية (13:00 - 17:00)",
    fr: "Après-midi (13h00 - 17h00)",
  },
];

const SERVICES = [
  {
    id: "consultation",
    ar: "فحص واستشارة",
    fr: "Consultation et bilan dentaire",
  },
  {
    id: "caries_fillings",
    ar: "علاج التسوس والحشوات",
    fr: "Soins des caries et obturations",
  },
  {
    id: "cleaning_whitening",
    ar: "تنظيف وتبييض الأسنان",
    fr: "Détartrage et blanchiment",
  },
  {
    id: "root_canal",
    ar: "علاج العصب والجذور",
    fr: "Traitement canalaire (endodontie)",
  },
  {
    id: "implants_prosthetics",
    ar: "زراعة وتركيب الأسنان",
    fr: "Implantologie et prothèses dentaires",
  },
];

const TEXTS = {
  fr: {
    title: "Prendre rendez-vous au cabinet",
    subtitle:
      "Choisissez la date et la période souhaitées ; notre secrétariat confirmera votre rendez-vous selon les disponibilités.",
    hoursHint: "Fermé le vendredi · Matin : 08h30–12h00 · Après-midi : 13h00–17h00",
    fridayClosed: "Non, le cabinet est fermé le vendredi. Veuillez choisir un autre jour.",
    fullName: "Nom complet",
    fullNamePlaceholder: "Ex. : Youssef Benali",
    phone: "Numéro de téléphone",
    phonePlaceholder: "0550000000",
    phoneLimitHint: `Limite autorisée : ${MAX_PHONE_DIGITS} chiffres`,
    phoneCountComplete: "complet",
    phoneIncomplete: `Veuillez saisir exactement ${MAX_PHONE_DIGITS} chiffres pour le numéro de téléphone.`,
    preferredDate: "Date souhaitée",
    timeSlot: "Période souhaitée",
    chooseSlot: "Choisir une période",
    service: "Type de soin / Service",
    notes: "Remarques (facultatif)",
    notesPlaceholder: "Précisez le motif de la visite ou toute information utile...",
    submit: "Confirmer la demande",
    submitting: "Envoi en cours...",
    missingFields:
      "Veuillez renseigner le nom complet, le téléphone, la date souhaitée et la période.",
    missingDb: "Configuration de la base de données incomplète.",
    success:
      "Votre demande a bien été enregistrée. Notre secrétariat vous contactera pour confirmer.",
    errorPrefix: "Envoi impossible pour le moment : ",
    unexpectedError: "Une erreur inattendue est survenue lors de l'envoi de la demande.",
  },
  ar: {
    title: "حجز موعد في العيادة",
    subtitle:
      "اختر التاريخ والفترة المناسبة؛ وستقوم السكرتيرة بتأكيد الموعد وتنظيم العدد حسب جاهزية الطبيب.",
    hoursHint: "العيادة مغلقة الجمعة · الفترة الصباحية: 08:30–12:00 · الفترة المسائية: 13:00–17:00",
    fridayClosed: "لا، العيادة مغلقة يوم الجمعة، يرجى اختيار يوم آخر.",
    fullName: "الاسم الكامل",
    fullNamePlaceholder: "مثال: يوسف بن علي",
    phone: "رقم الهاتف",
    phonePlaceholder: "0550000000",
    phoneLimitHint: `العدد المسموح به: ${MAX_PHONE_DIGITS} أرقام`,
    phoneCountComplete: "مكتمل",
    phoneIncomplete: `يرجى إدخال ${MAX_PHONE_DIGITS} أرقام بالضبط لرقم الهاتف.`,
    preferredDate: "التاريخ المفضل",
    timeSlot: "الفترة المفضلة",
    chooseSlot: "اختر الفترة",
    service: "نوع العلاج / الخدمة",
    notes: "ملاحظات إضافية (اختياري)",
    notesPlaceholder: "اذكر وصف الحالة أو أي ملاحظات تفيد الطبيب والسكرتيرة...",
    submit: "تأكيد طلب الموعد",
    submitting: "جاري إرسال الطلب...",
    missingFields: "يرجى ملء الاسم الكامل ورقم الهاتف والتاريخ المفضل والفترة.",
    missingDb: "إعدادات قاعدة البيانات غير مكتملة حالياً.",
    success: "تم تسجيل طلب الموعد بنجاح، وستقوم السكرتيرة بالتواصل معك لتأكيده.",
    errorPrefix: "تعذر إرسال طلب الحجز حالياً: ",
    unexpectedError: "حدث خطأ غير متوقع أثناء إرسال الطلب.",
  },
};

function extractDigits(val: string): string {
  return val.replace(/\D/g, "").slice(0, MAX_PHONE_DIGITS);
}

function isFridayDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return utcDate.getUTCDay() === 5;
}

function detectExternalLang(): LangCode | null {
  if (typeof document === "undefined") return null;
  const htmlLang = (document.documentElement.lang || "").toLowerCase();
  const htmlDir = (document.documentElement.dir || "").toLowerCase();
  if (htmlLang.startsWith("fr") || htmlDir === "ltr") return "fr";
  if (htmlLang.startsWith("ar") || htmlDir === "rtl") return "ar";
  return null;
}

export function BookingSection() {
  const [lang, setLang] = useState<LangCode>(() => detectExternalLang() ?? "ar");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState(SERVICES[0].id);
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const detected = detectExternalLang();
      if (detected) {
        setLang((prev) => (prev === detected ? prev : detected));
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang", "dir"],
    });
    return () => observer.disconnect();
  }, []);

  const t = TEXTS[lang];
  const isRtl = lang === "ar";
  const isFriday = isFridayDate(preferredDate);
  const digitCount = phone.length;
  const isPhoneComplete = digitCount === MAX_PHONE_DIGITS;
  const selectedServiceObj = SERVICES.find((item) => item.id === serviceId) ?? SERVICES[0];

  function handlePhoneChange(val: string) {
    const cleaned = extractDigits(val);
    setPhone(cleaned);
    setSuccessMsg("");
    if (
      errorMsg === TEXTS.ar.phoneIncomplete ||
      errorMsg === TEXTS.fr.phoneIncomplete
    ) {
      setErrorMsg("");
    }
  }

  function handleDateChange(val: string) {
    setPreferredDate(val);
    setSuccessMsg("");
    if (isFridayDate(val)) {
      setErrorMsg(TEXTS[lang].fridayClosed);
    } else if (errorMsg === TEXTS.ar.fridayClosed || errorMsg === TEXTS.fr.fridayClosed) {
      setErrorMsg("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!fullName.trim() || !phone.trim() || !preferredDate || !timeSlot) {
      setErrorMsg(t.missingFields);
      return;
    }

    if (!isPhoneComplete) {
      setErrorMsg(t.phoneIncomplete);
      return;
    }

    if (isFridayDate(preferredDate)) {
      setErrorMsg(t.fridayClosed);
      return;
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      setErrorMsg(t.missingDb);
      return;
    }

    const serviceLabel = lang === "fr" ? selectedServiceObj.fr : selectedServiceObj.ar;
    const periodLabel =
      lang === "fr"
        ? timeSlot === "08:30 - 12:00"
          ? "Matin (08h30 - 12h00)"
          : "Après-midi (13h00 - 17h00)"
        : timeSlot === "08:30 - 12:00"
        ? "الفترة الصباحية (08:30 - 12:00)"
        : "الفترة المسائية (13:00 - 17:00)";

    const combinedNotes = [
      lang === "fr" ? `Date : ${preferredDate}` : `التاريخ: ${preferredDate}`,
      lang === "fr" ? `Période : ${periodLabel}` : `الفترة: ${periodLabel}`,
      notes.trim() || null,
    ]
      .filter(Boolean)
      .join(" | ");

    setLoading(true);
    try {
      const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/appointments`;
      const headers = {
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Prefer: "return=minimal",
      };

      const candidatePayloads: Record<string, unknown>[] = [
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          service: serviceLabel,
          preferred_date: preferredDate,
          time_slot: timeSlot,
          notes: combinedNotes,
          status: "pending",
        },
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          service: serviceLabel,
          preferred_date: preferredDate,
          preferred_time: timeSlot,
          notes: combinedNotes,
          status: "pending",
        },
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          service: serviceLabel,
          preferred_date: preferredDate,
          notes: combinedNotes,
          status: "pending",
        },
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          service: serviceLabel,
          time_slot: timeSlot,
          notes: combinedNotes,
          status: "pending",
        },
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          service: serviceLabel,
          notes: combinedNotes,
          status: "pending",
        },
      ];

      let lastErrText = "";
      let inserted = false;

      for (const payload of candidatePayloads) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify([payload]),
        });

        if (res.ok) {
          inserted = true;
          break;
        }

        lastErrText = await res.text();
        if (res.status < 400 || res.status >= 500) {
          break;
        }
      }

      if (!inserted) {
        setErrorMsg(t.errorPrefix + (lastErrText || "Erreur d'insertion"));
      } else {
        setSuccessMsg(t.success);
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

  const counterText =
    lang === "ar"
      ? `${digitCount} / ${MAX_PHONE_DIGITS} أرقام${isPhoneComplete ? ` (${t.phoneCountComplete})` : ""}`
      : `${digitCount} / ${MAX_PHONE_DIGITS} chiffres${isPhoneComplete ? ` (${t.phoneCountComplete})` : ""}`;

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
                  inputMode="numeric"
                  maxLength={MAX_PHONE_DIGITS}
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder={t.phonePlaceholder}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                    isPhoneComplete
                      ? "border-emerald-400 focus:ring-emerald-500"
                      : "border-slate-300 focus:ring-teal-500"
                  }`}
                />
                <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">{t.phoneLimitHint}</span>
                  <span
                    dir="ltr"
                    className={`font-medium ${
                      isPhoneComplete ? "text-emerald-700" : "text-slate-600"
                    }`}
                  >
                    {counterText}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.preferredDate}
                </label>
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => handleDateChange(e.target.value)}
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
                  <option value="">{t.chooseSlot}</option>
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {lang === "ar" ? slot.ar : slot.fr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t.service}
                </label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SERVICES.map((item) => (
                    <option key={item.id} value={item.id}>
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
              disabled={loading || isFriday}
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
