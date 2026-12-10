import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL, clearAuthSession } from "./firebaseAuth";

const isValidJwtToken = (token) => {
  if (
    typeof token !== "string" ||
    !token.trim() ||
    token === "null" ||
    token === "undefined"
  ) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));

    if (payload?.exp && payload.exp * 1000 <= Date.now()) {
      return false;
    }

    return Boolean(payload?.id);
  } catch {
    return false;
  }
};

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  const validFormat = isValidJwtToken(token);
  const [unauthorizedToken, setUnauthorizedToken] = useState(null);
  const unauthorized = Boolean(token && unauthorizedToken === token);

  useEffect(() => {
    if (!validFormat) {
      clearAuthSession();
      return;
    }

    let cancelled = false;

    axios
      .get(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        if (!cancelled && res.data?.user) {
          localStorage.setItem("user", JSON.stringify(res.data.user));
        }
      })
      .catch((error) => {
        if (!cancelled && error.response?.status === 401) {
          clearAuthSession();
          setUnauthorizedToken(token);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, validFormat]);

  if (!validFormat || unauthorized) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;