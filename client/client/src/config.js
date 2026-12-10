// Central API base URL for the Swasthgram backend.
//
// Set VITE_API_URL in the hosting environment (e.g. Vercel) to the public
// backend URL (Render service URL). Locally it falls back to the dev
// server on port 5000. Never hardcode a localhost URL in pages —
// import API_BASE_URL from here instead.
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";
