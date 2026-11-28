import { useEffect, useState } from "react";
import { LangProvider } from "./lang";
import type { ServiceId } from "./i18n";
import { useBookings } from "./lib/useBookings";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Services } from "./components/Services";
import { BookingSection } from "./components/BookingSection";
import { Info } from "./components/Info";
import { Footer } from "./components/Footer";
import { AdminPanel } from "./components/AdminPanel";

function checkIsAdmin(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get("admin") === "1" || window.location.hash === "#admin";
}

function Page() {
  const api = useBookings();
  const [preset, setPreset] = useState<ServiceId | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(checkIsAdmin);

  useEffect(() => {
    const onNav = () => setIsAdmin(checkIsAdmin());
    window.addEventListener("popstate", onNav);
    window.addEventListener("hashchange", onNav);
    return () => {
      window.removeEventListener("popstate", onNav);
      window.removeEventListener("hashchange", onNav);
    };
  }, []);

  if (isAdmin) {
    return (
      <AdminPanel
        api={api}
        onClose={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setIsAdmin(false);
        }}
      />
    );
  }

  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Services onPick={setPreset} />
        <BookingSection api={api} presetService={preset} onPresetConsumed={() => setPreset(null)} />
        <Info />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <Page />
    </LangProvider>
  );
}
