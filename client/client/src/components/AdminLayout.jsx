import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL, clearAuthSession } from "./firebaseAuth";

const navIcons = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </>
  ),
  patients: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  doctors: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  applications: (
    <>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M9 14l2 2 4-4" />
    </>
  ),
  appointments: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </>
  ),
  emergencies: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </>
  ),
  telemedicine: (
    <>
      <path d="M23 7l-7 5 7 5V7z" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </>
  ),
  medicines: (
    <>
      <path d="M10.5 20.5a5.5 5.5 0 0 1-7.78-7.78l8.49-8.49a5.5 5.5 0 0 1 7.78 7.78l-8.49 8.49z" />
      <path d="M8.5 8.5l7 7" />
    </>
  ),
  abdm: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  activity: (
    <>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01" />
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
    </>
  ),
  home: (
    <>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </>
  ),
  menu: (
    <>
      <path d="M3 6h18" />
      <path d="M3 12h18" />
      <path d="M3 18h18" />
    </>
  ),
  close: (
    <>
      <path d="M18 6L6 18" />
      <path d="M6 6l12 12" />
    </>
  ),
};

function NavIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      {navIcons[name]}
    </svg>
  );
}

const navigation = [
  ["dashboard", "Overview"],
  ["patients", "Patients"],
  ["doctors", "Doctors"],
  ["applications", "Doctor applications"],
  ["appointments", "Appointments"],
  ["emergencies", "Emergency directory"],
  ["telemedicine", "Telemedicine"],
  ["medicines", "Medicine directory"],
  ["abdm", "ABDM status"],
  ["activity", "Activity logs"],
];

function AdminLayout() {
  const location = useLocation();
  const [authorization, setAuthorization] = useState("checking");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");
    axios
      .get(`${API_BASE_URL}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(() => {
        if (active) setAuthorization("allowed");
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          clearAuthSession();
          setAuthorization("unauthenticated");
        } else if (error.response?.status === 403) {
          setAuthorization("forbidden");
        } else {
          setAuthorization("error");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (authorization === "checking") {
    return (
      <div className="loading-state min-h-screen bg-gray-50">
        <p>Verifying administrator access...</p>
      </div>
    );
  }
  if (authorization === "unauthenticated") return <Navigate to="/login" replace />;
  if (authorization === "forbidden") return <Navigate to="/dashboard" replace />;
  if (authorization === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4 sm:p-6">
        <div className="card w-full max-w-lg text-center">
          <h1 className="text-xl font-bold text-red-700">
            Could not verify administrator access
          </h1>
          <p className="mt-2 text-base text-gray-600">
            The admin API is unavailable. Try again when the server is online.
          </p>
          <Link to="/dashboard" className="btn btn-secondary mt-6">
            <NavIcon name="home" />
            Go to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      {/* Mobile top bar with hamburger menu */}
      <div className="sticky top-0 z-20 flex min-h-[60px] items-center justify-between gap-3 bg-green-900 px-4 py-2 text-white md:hidden">
        <Link to="/admin" className="flex min-h-[44px] items-center gap-2 text-lg font-bold">
          <NavIcon name="home" />
          Swasthgram Admin
        </Link>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-400"
        >
          <NavIcon name={menuOpen ? "close" : "menu"} />
        </button>
      </div>

      {/* Mobile slide-down navigation */}
      {menuOpen && (
        <nav
          aria-label="Admin sections"
          className="border-b border-green-800 bg-green-900 px-3 py-3 md:hidden"
        >
          <ul className="space-y-1">
            {navigation.map(([section, label]) => {
              const href = section === "dashboard" ? "/admin" : `/admin/${section}`;
              const active =
                section === "dashboard"
                  ? location.pathname === "/admin" ||
                    location.pathname === "/admin/"
                  : location.pathname.startsWith(`/admin/${section}`);
              return (
                <li key={section}>
                  <Link
                    to={href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-medium transition ${
                      active
                        ? "bg-green-700 font-semibold text-white"
                        : "text-green-100 hover:bg-green-800 hover:text-white"
                    }`}
                  >
                    <NavIcon name={section} />
                    {label}
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-green-800 pt-2">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-medium text-green-100 hover:bg-green-800 hover:text-white"
              >
                <NavIcon name="home" />
                Return to application
              </Link>
            </li>
          </ul>
        </nav>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-green-900 text-white md:flex">
        <div className="px-6 py-6">
          <Link to="/admin" className="text-xl font-bold tracking-wide">
            Swasthgram Admin
          </Link>
          <p className="mt-1 text-sm text-green-200">Administration console</p>
        </div>
        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 pb-4">
          <ul className="space-y-1">
            {navigation.map(([section, label]) => {
              const href = section === "dashboard" ? "/admin" : `/admin/${section}`;
              const active =
                section === "dashboard"
                  ? location.pathname === "/admin" ||
                    location.pathname === "/admin/"
                  : location.pathname.startsWith(`/admin/${section}`);
              return (
                <li key={section}>
                  <Link
                    to={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-medium transition ${
                      active
                        ? "bg-green-700 font-semibold text-white"
                        : "text-green-100 hover:bg-green-800 hover:text-white"
                    }`}
                  >
                    <NavIcon name={section} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-green-800 px-3 py-4">
          <Link
            to="/dashboard"
            className="flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-medium text-green-100 hover:bg-green-800 hover:text-white"
          >
            <NavIcon name="home" />
            Return to application
          </Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
