import { useEffect, useState } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Services from "./components/Services";
import Info from "./components/Info";
import BookingSection from "./components/BookingSection";
import Footer from "./components/Footer";
import AdminPanel from "./components/AdminPanel";

function checkIsAdminRoute() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("admin") === "1";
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
    <div dir="rtl" className="min-h-screen bg-white text-slate-900">
      <Header />
      <main>
        <Hero />
        <Services />
        <Info />
        <BookingSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
