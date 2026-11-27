import { useState } from "react";
import { LangProvider } from "./lang";
import type { ServiceId } from "./i18n";
import { useBookings } from "./lib/useBookings";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Services } from "./components/Services";
import { BookingSection } from "./components/BookingSection";
import { Info } from "./components/Info";
import { Footer } from "./components/Footer";

function Page() {
  const api = useBookings();
  const [preset, setPreset] = useState<ServiceId | "">("");
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Services onPick={setPreset} />
        <BookingSection api={api} presetService={preset} />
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
