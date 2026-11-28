import { useEffect, useState, type ComponentType } from "react";
import * as HeaderMod from "./components/Header";
import * as HeroMod from "./components/Hero";
import * as ServicesMod from "./components/Services";
import * as InfoMod from "./components/Info";
import * as BookingMod from "./components/BookingSection";
import * as FooterMod from "./components/Footer";
import * as AdminMod from "./components/AdminPanel";

type AnyComp = ComponentType<Record<string, unknown>>;

function pickComp(mod: unknown, namedKey: string): AnyComp | undefined {
  const m = mod as Record<string, unknown>;
  return (m.default as AnyComp | undefined) || (m[namedKey] as AnyComp | undefined);
}

const Header = pickComp(HeaderMod, "Header");
const Hero = pickComp(HeroMod, "Hero");
const Services = pickComp(ServicesMod, "Services");
const Info = pickComp(InfoMod, "Info");
const BookingSection = pickComp(BookingMod, "BookingSection");
const Footer = pickComp(FooterMod, "Footer");
const AdminPanel = pickComp(AdminMod, "AdminPanel");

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

  if (isAdmin && AdminPanel) {
    return <AdminPanel />;
  }

  return (
    <div dir="rtl" className="min-h-screen bg-white text-slate-900">
      {Header && <Header />}
      <main>
        {Hero && <Hero />}
        {Services && <Services />}
        {Info && <Info />}
        {BookingSection && <BookingSection />}
      </main>
      {Footer && <Footer />}
    </div>
  );
}

export default App;
