import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./i18n/locales/en.json";
import hi from "./i18n/locales/hi.json";

const STORAGE_KEY = "swasthgram-lang";

function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "hi") return saved;
  } catch {
    // storage unavailable — fall through to browser detection
  }
  const browser = (navigator.language || "en").toLowerCase();
  if (browser.startsWith("hi")) return "hi";
  return "en";
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
  },
  lng: detectLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export function setAppLanguage(lng) {
  const next = lng === "hi" ? "hi" : "en";
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  return i18n.changeLanguage(next);
}

export default i18n;
