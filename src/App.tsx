import {
  Component,
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import * as HeaderMod from "./components/Header";
import * as HeroMod from "./components/Hero";
import * as ServicesMod from "./components/Services";
import * as InfoMod from "./components/Info";
import * as BookingMod from "./components/BookingSection";
import * as FooterMod from "./components/Footer";
import * as AdminMod from "./components/AdminPanel";

type AnyComp = ComponentType<Record<string, unknown>>;

function pickComp(mod: unknown, namedKey: string): AnyComp | undefined {
  if (!mod || typeof mod !== "object") return undefined;
  const m = mod as Record<string, unknown>;
  const cand = (m.default as AnyComp | undefined) || (m[namedKey] as AnyComp | undefined);
  return typeof cand === "function" ? cand : undefined;
}

const Header = pickComp(HeaderMod, "Header");
const Hero = pickComp(HeroMod, "Hero");
const Services = pickComp(ServicesMod, "Services");
const Info = pickComp(InfoMod, "Info");
const BookingSection = pickComp(BookingMod, "BookingSection");
const Footer = pickComp(FooterMod, "Footer");
const AdminPanel = pickComp(AdminMod, "AdminPanel");

const defaultTranslations: Record<string, any> = {
  ar: {
    skip: "انتقل إلى المحتوى الرئيسي",
    clinicName: "عيادة طب الأسنان د. سعيدي",
    clinicSub: "Cabinet dentaire dr saidi",
    menu: "القائمة",
    nav: {
      home: "الرئيسية",
      services: "الخدمات",
      booking: "حجز موعد",
      contact: "اتصل بنا",
    },
  },
  fr: {
    skip: "Aller au contenu principal",
    clinicName: "Cabinet dentaire dr saidi",
    clinicSub: "عيادة طب الأسنان د. سعيدي",
    menu: "Menu",
    nav: {
      home: "Accueil",
      services: "Services",
      booking: "Rendez-vous",
      contact: "Contact",
    },
  },
};

interface LangContextValue {
  lang: "ar" | "fr";
  setLang: (l: "ar" | "fr") => void;
  t: Record<string, any>;
}

const FallbackLangContext = createContext<LangContextValue>({
  lang: "ar",
  setLang: () => {},
  t: defaultTranslations.ar,
});

export function useFallbackLang() {
  return useContext(FallbackLangContext);
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div dir="ltr" className="min-h-screen bg-amber-50 text-amber-950 p-6 font-mono text-sm">
          <h2 className="text-base font-bold mb-2">App Runtime Error:</h2>
          <pre className="whitespace-pre-wrap bg-white p-4 rounded border border-amber-200">
            {this.state.error.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function checkIsAdminRoute() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("admin") === "1";
}

export function App() {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => checkIsAdminRoute());
  const [lang, setLang] = useState<"ar" | "fr">("ar");

  useEffect(() => {
    const onRouteChange = () => setIsAdmin(checkIsAdminRoute());
    window.addEventListener("popstate", onRouteChange);
    window.addEventListener("hashchange", onRouteChange);
    return () => {
      window.removeEventListener("popstate", onRouteChange);
      window.removeEventListener("hashchange", onRouteChange);
    };
  }, []);

  const value: LangContextValue = {
    lang,
    setLang,
    t: defaultTranslations[lang] || defaultTranslations.ar,
  };

  return (
    <ErrorBoundary>
      <FallbackLangContext.Provider value={value}>
        {isAdmin && AdminPanel ? (
          <AdminPanel />
        ) : (
          <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-white text-slate-900">
            {Header && <Header />}
            <main id="main">
              {Hero && <Hero />}
              {Services && <Services />}
              {Info && <Info />}
              {BookingSection && <BookingSection />}
            </main>
            {Footer && <Footer />}
          </div>
        )}
      </FallbackLangContext.Provider>
    </ErrorBoundary>
  );
}

export default App;
