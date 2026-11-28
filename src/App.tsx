import { useEffect, useState } from "react";
import { LangProvider } from "./lang";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Services } from "./components/Services";
import { Info } from "./components/Info";
import { BookingSection } from "./components/BookingSection";
import { Footer } from "./components/Footer";
import { AdminPanel } from "./components/AdminPanel";

function isAdminRoute() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("admin") === "1";
}

export function App() {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => isAdminRoute());

  useEffect(() => {
    const onChange = () => setIsAdmin(isAdminRoute());
    window.addEventListener("popstate", onChange);
    window.addEventListener("hashchange", onChange);
    return () => {
      window.removeEventListener("popstate", onChange);
      window.removeEventListener("hashchange", onChange);
    };
  }, []);

  return (
    <LangProvider>
      {isAdmin ? (
        <AdminPanel />
      ) : (
        <>
          <Header />
          <main id="main">
            <Hero />
            <Services />
            <Info />
            <BookingSection />
          </main>
          <Footer />
        </>
      )}
    </LangProvider>
  );
}

export default App;
