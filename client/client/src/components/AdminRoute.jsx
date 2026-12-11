import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import ProtectedRoute from "./ProtectedRoute";
import { API_BASE_URL, clearAuthSession } from "./firebaseAuth";

// Admin-only route guard.
//
// ProtectedRoute proves the visitor is logged in. This component then
// re-checks the role with a fresh /api/auth/me call instead of trusting
// the "user" object in localStorage, because that copy can be stale
// (right after an admin promotion, or after a Firebase migration
// re-links the account to a new Firebase UID).
//
// - Not logged in            -> /login
// - Logged in, not an admin  -> /dashboard (the admin page never opens)
// - Logged in as admin       -> the admin page
// Backend /api/admin routes enforce the admin role again server-side,
// so this guard is the visible difference between admin and login;
// the server stays the real protection.
function AdminRoleCheck({ children }) {
  // Start at "login" when there is no token at all, so the effect never
  // has to set state synchronously.
  const [status, setStatus] = useState(() =>
    localStorage.getItem("token") ? "checking" : "login"
  ); // checking | admin | denied | login

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return undefined;
    }

    let cancelled = false;

    axios
      .get(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        if (cancelled) {
          return;
        }
        setStatus(res.data?.user?.role === "admin" ? "admin" : "denied");
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        if (error.response?.status === 401) {
          clearAuthSession();
          setStatus("login");
        } else {
          // Cannot prove admin role (server unreachable, etc.): fail
          // closed and keep the admin page hidden.
          setStatus("denied");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="loading-state" role="status">
        Loading...
      </div>
    );
  }

  if (status === "login") {
    return <Navigate to="/login" replace />;
  }

  if (status === "denied") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function AdminRoute({ children }) {
  return (
    <ProtectedRoute>
      <AdminRoleCheck>{children}</AdminRoleCheck>
    </ProtectedRoute>
  );
}

export default AdminRoute;
