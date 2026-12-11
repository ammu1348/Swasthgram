import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "./firebaseAuth";
import LanguageSwitcher from "./LanguageSwitcher";
import { usePolling } from "../hooks/usePolling";

// A stored token only counts as "logged in" while it is still valid.
// An expired token left in localStorage used to keep the notification
// bell visible after the session had effectively ended.
function hasValidSession() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      return false;
    }
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function Navbar() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoggedIn] = useState(hasValidSession);

  const fetchUnreadCount = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/notifications?limit=1`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // The bell keeps its last count; a failed count never
      // blocks the navigation bar.
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      void fetchUnreadCount();
    }
  }, [isLoggedIn, fetchUnreadCount]);

  // Real-time polling: refresh the bell badge every 30 seconds
  // while logged in (pauses automatically in a hidden tab).
  usePolling(fetchUnreadCount, 30000, { enabled: isLoggedIn });

  const navLinks = [
    { href: "#home", label: t("nav.home") },
    { href: "#about", label: t("nav.about") },
    { href: "#features", label: t("nav.features") },
    { href: "#contact", label: t("nav.contact") },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-green-700 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl"
        >
          <span aria-hidden="true">🌿</span> <span>SwasthGram</span>
        </Link>

        {/* Navigation — desktop */}
        <ul className="hidden md:flex items-center gap-10 text-white font-medium">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="inline-block py-2 hover:underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Right Side — desktop */}
        <div className="hidden md:flex items-center gap-4">

          {isLoggedIn && (
            <Link
              to="/notifications"
              aria-label={t("notifications.title")}
              className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white hover:bg-white/10"
            >
              <span aria-hidden="true" className="text-2xl leading-none">
                🔔
              </span>
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )}

          <LanguageSwitcher />

          {isLoggedIn ? (
            <Link to="/dashboard" className="btn bg-yellow-400 text-green-900 hover:bg-yellow-300">
              {t("common.dashboard")}
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn bg-green-500 text-white hover:bg-green-600">
                {t("common.register")}
              </Link>

              <Link to="/login" className="btn bg-yellow-400 text-green-900 hover:bg-yellow-300">
                {t("common.login")}
              </Link>
            </>
          )}

        </div>

        {/* Hamburger — mobile only */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label="Menu"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white hover:bg-white/10 md:hidden"
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            {menuOpen ? "✕" : "☰"}
          </span>
        </button>

      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-white/20 bg-green-800 px-4 pt-2 pb-5 md:hidden">
          <ul className="text-white font-medium">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block min-h-[44px] rounded-lg px-3 py-3 hover:bg-white/10"
                >
                  {link.label}
                </a>
              </li>
            ))}
            {isLoggedIn && (
              <li>
                <Link
                  to="/notifications"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-lg px-3 py-3 hover:bg-white/10"
                >
                  <span>🔔 {t("notifications.title")}</span>
                  {unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            )}
          </ul>

          <div className="mt-3 flex justify-start px-1">
            <LanguageSwitcher />
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="btn btn-block bg-yellow-400 text-green-900 hover:bg-yellow-300"
              >
                {t("common.dashboard")}
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-block bg-green-500 text-white hover:bg-green-600"
                >
                  {t("common.register")}
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-block bg-yellow-400 text-green-900 hover:bg-yellow-300"
                >
                  {t("common.login")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
