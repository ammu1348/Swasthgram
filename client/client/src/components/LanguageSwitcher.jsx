import { useTranslation } from "react-i18next";
import { setAppLanguage } from "../i18n";

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current = i18n.language === "hi" ? "hi" : "en";

  return (
    <div
      className="flex items-center rounded-lg overflow-hidden border border-white/40"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setAppLanguage("en")}
        aria-pressed={current === "en"}
        className={
          current === "en"
            ? "min-h-[44px] bg-white text-green-700 px-3 py-2 text-sm font-semibold sm:px-4"
            : "min-h-[44px] bg-transparent text-white px-3 py-2 text-sm font-semibold hover:bg-white/10 sm:px-4"
        }
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setAppLanguage("hi")}
        aria-pressed={current === "hi"}
        className={
          current === "hi"
            ? "min-h-[44px] bg-white text-green-700 px-3 py-2 text-sm font-semibold sm:px-4"
            : "min-h-[44px] bg-transparent text-white px-3 py-2 text-sm font-semibold hover:bg-white/10 sm:px-4"
        }
      >
        हिन्दी
      </button>
    </div>
  );
}

export default LanguageSwitcher;
