import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

function Footer() {
  const { t } = useTranslation();

  const footerLinks = [
    { href: "#home", label: t("nav.home") },
    { href: "#about", label: t("nav.about") },
    { href: "#features", label: t("nav.features") },
    { href: "#contact", label: t("nav.contact") },
  ];

  return (
    <footer className="bg-green-900 text-white px-4 py-10 text-center">
      <h2 className="text-2xl font-bold">
        <span aria-hidden="true">🌿</span> SwasthGram
      </h2>

      <p className="mt-3 text-base text-green-200">
        {t("footer.tagline")}
      </p>

      <nav aria-label="Footer" className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        {footerLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="inline-block min-h-[44px] px-3 py-3 text-base font-medium text-green-100 hover:text-white hover:underline"
          >
            {link.label}
          </a>
        ))}
        <Link
          to="/register"
          className="inline-block min-h-[44px] px-3 py-3 text-base font-medium text-green-100 hover:text-white hover:underline"
        >
          {t("common.register")}
        </Link>
        <Link
          to="/login"
          className="inline-block min-h-[44px] px-3 py-3 text-base font-medium text-green-100 hover:text-white hover:underline"
        >
          {t("common.login")}
        </Link>
      </nav>

      <p className="mt-4 text-sm text-green-200">
        {t("footer.rights")}
      </p>
    </footer>
  );
}

export default Footer;
