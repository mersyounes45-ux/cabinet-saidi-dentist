import { useState } from "react";

const supabaseUrl =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY || "";

export function BookingSection() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("فحص واستشارة");
  const [preferredDate, setPreferredDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!fullName.trim() || !phone.trim() || !preferredDate) {
      setErrorMsg("يرجى ملء الاسم الكامل ورقم الهاتف وتاريخ الموعد.");
      return;
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      setErrorMsg("إعدادات قاعدة البيانات غير مكتملة حالياً.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/appointments`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify([
          {
            full_name: fullName.trim(),
            phone: phone.trim(),
            service,
            preferred_date: preferredDate,
            notes: notes.trim() || null,
            status: "pending",
          },
        ]),
      });

      if (!res.ok) {
        const errText = await res.text();
        setErrorMsg("تعذر إرسال طلب الحجز حالياً: " + (errText || res.statusText));
      } else {
        setSuccessMsg("تم تسجيل طلب موعدك بنجاح، سنتواصل معك لتأكيد الوقت.");
        setFullName("");
        setPhone("");
        setPreferredDate("");
        setNotes("");
      }
    } catch {
      setErrorMsg("حدث خطأ غير متوقع أثناء إرسال الطلب.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="booking" dir="rtl" className="py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">حجز موعد في العيادة</h2>
          <p className="text-sm text-slate-600 mb-6">
            اختر الخدمة والتاريخ المناسب وسنقوم بتأكيد موعدك في أقرب وقت.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                الاسم الكامل
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: يوسف بن علي"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0550 00 00 00"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  التاريخ المفضل
                </label>
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                نوع العلاج / الخدمة
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="فحص واستشارة">فحص واستشارة</option>
                <option value="علاج التسوس والحشوات">علاج التسوس والحشوات</option>
                <option value="تنظيف وتبييض الأسنان">تنظيف وتبييض الأسنان</option>
                <option value="علاج العصب والجذور">علاج العصب والجذور</option>
                <option value="زراعة وتركيب الأسنان">زراعة وتركيب الأسنان</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ملاحظات إضافية (اختياري)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="هل هناك ألم معين أو ملاحظات تود إضافتها؟"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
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
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition"
            >
              {loading ? "جاري إرسال الطلب..." : "تأكيد طلب الموعد"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default BookingSection;
