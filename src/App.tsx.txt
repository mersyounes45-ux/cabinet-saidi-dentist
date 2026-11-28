import { useEffect, useState } from "react";
import { AdminPanel } from "./components/AdminPanel";

function checkIsAdminRoute(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("admin") === "1" || window.location.hash === "#admin";
}

export function App() {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => checkIsAdminRoute());

  useEffect(() => {
    const onRouteChange = () => {
      setIsAdmin(checkIsAdminRoute());
    };
    window.addEventListener("popstate", onRouteChange);
    window.addEventListener("hashchange", onRouteChange);
    return () => {
      window.removeEventListener("popstate", onRouteChange);
      window.removeEventListener("hashchange", onRouteChange);
    };
  }, []);

  if (isAdmin) {
    return <AdminPanel />;
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-lg bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">عيادة السعيدي لطب الأسنان</h1>
        <p className="text-sm text-slate-600">
          تم تحديث ملفات البناء الأساسية بنجاح. للوصول إلى لوحة الإدارة أضف <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">?admin=1</span> في نهاية الرابط.
        </p>
      </div>
    </div>
  );
}

export default App;
