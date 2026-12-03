import { useState, useContext, createContext } from "react";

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

// يقرأ اللغة من LangProvider إذا وُجد، وإلا يعتمد الفرنسية افتراضياً مثل Arena
const FallbackLangContext = createContext<LangContextValue>({});

const TIME_SLOTS = [
  { value: "08:30 - 10:00", ar: "08:30 - 10:00 (صباحاً)", fr: "08h30 - 10h00 (Matin)" },
  { value: "10:00 - 12:00", ar: "10:00 - 12:00 (صباحاً)", fr: "10h00 - 12h00 (Matin)" },
  { value: "13:30 - 15:30", ar: "13:30 - 15:30 (مساءً)", fr: "13h30 - 15h30 (Après-midi)" },
  { value: "15:30 - 17:00", ar: "15:30 - 17:00 (مساءً)", fr: "15h30 - 17h00 (Après-midi)" },
];

const SERVICES = [
  { value: "فحص واستشارة", ar: "فحص واستشارة", fr: "Consultation & Bilan" },
  { value: "علاج التسوس والحشوات", ar: "علاج التسوس والحشوات", fr: "Soins & Caries" },
  { value: "تنظيف وتبييض الأسنان", ar: "تنظيف وتبييض الأسنان", fr: "Détartrage & Blanchiment" },
  { value: "علاج العصب والجذور", ar: "علاج العصب والجذور", fr: "Traitement canalaire" },
  { value: "زراعة وتركيب الأسنان", ar: "زراعة وتركيب الأسنان", fr: "Implantologie & Prothèse" },
];

const TEXTS = {
  fr: {
    title: "Prendre rendez-vous au cabinet",
    subtitle:
      "Choisissez le créneau et la date souhaités, nous vous confirmerons le rendez-vous rapidement.",
    hoursHint: "Sam–Mer : 08h00–17h00 · Jeu : 09h00–17h00",
    fullName: "Nom complet",
    fullNamePlaceholder: "Ex. : Youssef Benali",
    phone: "Numéro de téléphone",
    phonePlaceholder: "0550 00 00 00",
    preferredDate: "Date souhaitée",
    timeSlot: "Créneau horaire",
    chooseSlot: "Choisir un créneau",
    service: "Type de soin / Service",
    notes: "Remarques (facultatif)",
    notesPlaceholder: "Douleur particulière ou information utile pour nous...",
    submit: "Confirmer la demande",
    submitting: "Envoi en cours...",
    missingFields: "Veuillez remplir le nom complet, le téléphone, la date et le créneau horaire.",
    missingDb: "Paramètres de base de données incomplets.",
    success: "Votre demande de rendez-vous a bien été enregistrée. Nous vous contacterons pour confirmer.",
    errorPrefix: "Impossible d'envoyer la demande actuellement : ",
    unexpectedError: "Une erreur inattendue s'est produite lors de l'envoi.",
  },
  ar: {
    title: "حجز موعد في العيادة",
    subtitle: "اختر الفترة والوقت والتاريخ المناسب وسنقوم بتأكيد موعدك في أقرب وقت.",
    hoursHint: "السبت–الأربعاء: 08:00–17:00 · الخميس: 09:00–17:00",
    fullName: "الاسم الكامل",
    fullNamePlaceholder: "مثال: يوسف بن علي",
    phone: "رقم الهاتف",
    phonePlaceholder: "0550 00 00 00",
    preferredDate: "التاريخ المفضل",
    timeSlot: "الوقت / الفترة المفضلة",
    chooseSlot: "اختر وقتاً مناسباً",
    service: "نوع العلاج / الخدمة",
    notes: "ملاحظات إضافية (اختياري)",
    notesPlaceholder: "هل هناك ألم معين أو ملاحظات تود إضافتها؟",
    submit: "تأكيد طلب الموعد",
    submitting: "جاري إرسال الطلب...",
    missingFields: "يرجى ملء الاسم الكامل ورقم الهاتف وتاريخ الموعد والوقت.",
    missingDb: "إعدادات قاعدة البيانات غير مكتملة حالياً.",
    success: "تم تسجيل طلب موعدك بنجاح، سنتواصل معك لتأكيد الوقت.",
    errorPrefix: "تعذر إرسال طلب الحجز حالياً: ",
    unexpectedError: "حدث خطأ غير متوقع أثناء إرسال الطلب.",
  },
};

export function BookingSection() {
  const ctx = useContext(FallbackLangContext);
  const detectedLang: LangCode =
    ctx.lang === "ar" || ctx.language === "ar" || ctx.locale === "ar" ? "ar" : "fr";

  const [lang, setLang] = useState<LangCode>(detectedLang);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState(SERVICES[0].value);
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const t = TEXTS[lang];
  const isRtl = lang === "ar";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!fullName.trim() || !phone.trim() || !preferredDate || !timeSlot) {
      setErrorMsg(t.missingFields);
      return;
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      setErrorMsg(t.missingDb);
      return;
    }

    const combinedNotes = [
      `Créneau/الوقت: ${timeSlot}`,
      notes.trim() || null,
    ]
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

      // إذا لم يكن عمود preferred_time موجوداً بعد في جدول Supabase، نعيد الإرسال بدونه مع الاحتفاظ بالوقت داخل notes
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
              disabled={loading}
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
