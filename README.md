# Swasthgram

**A full-stack digital healthcare platform for verified doctors, appointment booking, online payments, health records, prescriptions, notifications, an ML symptom checker, and admin-managed care workflows.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-swasthgram.vercel.app-16a34a?style=for-the-badge)](https://swasthgram.vercel.app)
[![Backend API](https://img.shields.io/badge/Backend%20API-Render-2563eb?style=for-the-badge)](https://swasthgram-4bx8.onrender.com/health)
[![Backend Tests](https://img.shields.io/badge/Backend%20Tests-62%20passing-brightgreen?style=for-the-badge)](#testing)
[![ML Service](https://img.shields.io/badge/ML%20Service-FastAPI-009688?style=for-the-badge)](https://swasthgram-ml.onrender.com/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase%20Auth-FFCA28?logo=firebase&logoColor=black)
![Razorpay](https://img.shields.io/badge/Razorpay-Payments-0C2451?logo=razorpay&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-ML%20Service-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?logo=scikitlearn&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-Maps-199900?logo=leaflet&logoColor=white)

> **Live app:** https://swasthgram.vercel.app  
> **Backend health check:** https://swasthgram-4bx8.onrender.com/health  
> **ML service health check:** https://swasthgram-ml.onrender.com/health  
> **Repository:** https://github.com/ammu1348/Swasthgram

Swasthgram is built for patients, doctors, and administrators in one role-based system. Patients can discover verified doctors, book real schedule-based appointment slots, pay the consultation fee online, and download a payment receipt; doctors manage profiles, availability, appointments, and prescriptions; administrators verify doctor applications and operate the platform from an audited admin panel. A separate Python ML service provides a symptom checker and a diabetes-risk estimate, and a nearby-healthcare map shows real hospitals and clinics around the patient.

The interface is designed to stay understandable for first-time digital users: simple wording, large touch targets, labelled actions, empty states instead of fabricated data, and Hindi + English language support.

---

## Screenshots

![Swasthgram landing page with 3D healthcare hero](docs/screenshots/landing.png)

| Patient dashboard | Verified doctors |
| --- | --- |
| ![Patient dashboard](docs/screenshots/dashboard.png) | ![Verified doctor directory](docs/screenshots/doctors.png) |

| Booked appointment — paid, with receipt | ML symptom checker |
| --- | --- |
| ![Booked appointment with payment and receipt](docs/screenshots/booking.png) | ![ML symptom checker results](docs/screenshots/symptom-checker.png) |

| Nearby healthcare map | Notifications |
| --- | --- |
| ![Nearby hospitals and clinics on a map](docs/screenshots/nearby-map.png) | ![In-app notifications](docs/screenshots/notifications.png) |

| AI health assistant | Healthcare services |
| --- | --- |
| ![AI health assistant](docs/screenshots/ai-assistant.png) | ![Healthcare services grid](docs/screenshots/services.png) |

![Admin panel](docs/screenshots/admin.png)

---

## Features

### For patients

- Register and sign in with Firebase Auth; application role is resolved from the backend database.
- Search and filter verified doctors by name, specialization, hospital, and location fields.
- View doctor profiles, consultation details, weekly availability, and generated appointment slots.
- Book, cancel, and reschedule appointments with protection against double-booking the same active slot.
- Pay the consultation fee online through Razorpay Checkout (UPI, cards, netbanking). The appointment moves from Pending to Confirmed only after the backend verifies the payment; failed payments keep the booking and can be retried.
- Download or print a payment receipt (receipt number, doctor, hospital, amount, payment ID) for every paid appointment.
- Check symptoms with an ML symptom checker that suggests possible conditions and the right doctor specialization, and estimate diabetes risk from basic health inputs — always with a clear "not a medical diagnosis" disclaimer and an emergency warning for danger symptoms.
- Find nearby hospitals, clinics, doctors, and pharmacies on a Leaflet/OpenStreetMap map, with distance and directions.
- See appointment, payment, and notification updates appear automatically through real-time polling, without refreshing the page.
- Receive in-app notifications for booking, cancellation, rescheduling, payment success, doctor-application updates, and new prescriptions.
- Upload, view, download, and delete private health records (PDF/JPG/PNG, size-validated).
- View medicines and prescriptions linked to their account.
- Browse the emergency directory and call listed services through `tel:` links.
- Use the AI health assistant for general health information; emergency symptoms are detected before the AI model is called and the interface shows a medical disclaimer.
- Switch the interface between Hindi and English.

### For doctors

- Apply to join as a doctor with professional and registration details.
- Get reviewed through an admin approval/rejection workflow before appearing as a verified doctor.
- Maintain profile information, specialization, hospital, experience, and consultation fee.
- Configure weekly working days, working hours, breaks, and consultation duration.
- View and manage appointments connected to their doctor profile.
- Create prescriptions for authorized patients.
- Access patient health records only where the backend authorization rules allow it.

### For administrators

- Ten-section admin panel: Dashboard, Patients, Doctors, Applications, Appointments, Emergencies, Telemedicine, Medicines, ABDM, and Activity.
- Approve or reject doctor applications; add, edit, verify, and remove doctor profiles.
- When an admin adds or updates a doctor's available days/time, the backend synchronizes a real `DoctorSchedule`, so the doctor becomes bookable from generated slots.
- Manage emergency-directory entries, telemedicine sessions, and the medicine catalogue.
- Review platform activity through durable admin audit records.
- Admin APIs require a current admin identity on the backend; public registration cannot create an admin account.

### Platform

- Role-based access control for patient, doctor, and admin workflows.
- In-app notification centre with unread badge, paginated list, mark-one-read, and mark-all-read.
- Razorpay payments (currently test mode) with server-side order creation from the doctor's fee, HMAC signature verification, webhook handling for captured/failed payments, idempotent confirmation, and downloadable receipts.
- Real-time updates by polling: notification bell and appointments refresh every 30 seconds, dashboard every 60 seconds, paused automatically when the browser tab is hidden. This is polling, not WebSockets — see limitations.
- Separate FastAPI ML service (symptom checker + diabetes-risk model) reached through an authenticated Node proxy (`/api/ml`), so the ML service needs no public auth surface of its own.
- Nearby-healthcare maps with Leaflet and OpenStreetMap/Overpass data, verified live with real hospitals and clinics, distances, and direction links.
- Debounced doctor search that keeps current results visible while typing instead of blanking the page into a loading state.
- Responsive React interface with a shared design system and accessible, mobile-friendly controls.
- Code-split Three.js 3D hero on the landing page, with WebGL and reduced-motion fallbacks.
- Hindi + English internationalization with i18next.
- Security hardening: Helmet headers, CORS allowlist, global and authentication rate limits, JSON body-size limits, and proxy-aware client IP handling on Render.
- 62 automated backend tests covering authentication, authorization, booking concurrency, doctor verification, schedules, health-record privacy, prescriptions, notifications, payments and receipts, the ML proxy, security middleware, admin operations, and ABDM code paths.
- ABDM integration code for gateway, M4, record-share, Scan & Pay, and Scan & Register workflows. **The ABDM sandbox organisation review is in progress** (the review query was answered with the live website on 11 December 2026); **Swasthgram is not ABDM-certified and does not claim ABDM approval or compliance.**
- Deployed frontend on Vercel, backend and ML service on Render, and database on MongoDB Atlas, with auto-deploy on push to `main`.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios |
| UI / experience | i18next + react-i18next, Three.js, React Three Fiber, Recharts |
| Backend | Node.js, Express 5, REST APIs |
| Database | MongoDB with Mongoose |
| Authentication | Firebase Auth, Firebase Admin SDK, JWT, role-based authorization |
| AI assistant | Groq API for the health assistant, with pre-model emergency-symptom detection |
| ML service | Python, FastAPI, scikit-learn, pandas — symptom checker (RandomForest) and diabetes-risk model (Logistic Regression), deployed as a separate Render service |
| Payments | Razorpay Checkout, server-side orders, HMAC signature verification, webhooks (test mode) |
| Maps | Leaflet, React Leaflet, OpenStreetMap / Overpass API |
| File handling | Multer with type/size validation and private health-record storage |
| Security | Helmet, express-rate-limit, CORS allowlist, request-size limits |
| Testing | Node.js built-in test runner, MongoDB Memory Server for database-backed tests |
| Deployment | Vercel (frontend), Render (backend + ML service), MongoDB Atlas (database) |
| Health interoperability | ABDM gateway/M4/record-share/scan workflows — sandbox organisation review in progress |

---

## Architecture

```mermaid
flowchart LR
    Patient[Patient] --> Web[React + Vite SPA<br/>Vercel]
    Doctor[Doctor] --> Web
    Admin[Administrator] --> Web

    Web -->|Firebase sign-in| Firebase[Firebase Auth]
    Web -->|REST API + JWT / Firebase token| API[Express API<br/>Render]

    API --> AuthZ[Auth + role middleware]
    AuthZ --> Controllers[Controllers and services]
    Controllers --> Mongo[(MongoDB Atlas)]
    Controllers --> Files[Private health-record storage]
    Controllers --> Groq[Groq AI API]
    Controllers -->|Create order / verify signature| Razorpay[Razorpay]
    Razorpay -.->|Webhook: payment.captured / payment.failed| API
    Controllers -->|Authenticated /api/ml proxy| ML[FastAPI ML service<br/>Render]
    Web --> Maps[Leaflet + OpenStreetMap<br/>nearby healthcare]
    Controllers -.->|Sandbox review in progress| ABDM[ABDM sandbox services]

    API --> Notify[Best-effort notification writer]
    Notify --> Mongo
```

The frontend is a single-page application. The Express API owns authorization, booking rules, schedule generation, notification creation, audit logging, and all database access. Firebase handles identity sign-in, while Swasthgram's database remains the source of truth for each user's application role. Payments are confirmed by the backend — Razorpay signature verification plus webhooks — never by trusting the browser. The ML service is a separate FastAPI deployment; the browser only talks to the authenticated Express proxy, which forwards prediction requests and returns a clear `503` if the ML service is not configured.

---

## Key engineering highlights

### Database-enforced double-booking prevention

Appointment creation does not rely only on a frontend check or a read-then-write race. Active appointments carry a slot key protected by a unique sparse MongoDB index, so concurrent attempts to book the same doctor/date/time cannot both succeed. The backend test suite includes a concurrent double-booking test.

### Schedule synchronization for admin-added doctors

The admin form collects human-readable availability such as `Monday`–`Saturday` and `09:00 AM - 05:00 PM`, but booking slots are generated from structured `DoctorSchedule` documents. A synchronization utility parses and validates the admin input, upserts weekly working days, preserves consultation duration and applicable breaks, and rejects unparseable availability instead of silently creating an unbookable doctor. A backfill script repairs doctors created before this synchronization existed.

### Best-effort notifications that cannot break care workflows

Booking, cancellation, rescheduling, application-status, and prescription events create in-app notifications through a shared writer. Notification failures are logged and swallowed rather than failing the underlying appointment or prescription operation. Users can list only their own notifications, see an unread count, and mark notifications read individually or in bulk.

### Authorization beyond hiding buttons

Public registration always creates a patient account, even if a client submits an admin role. Protected APIs verify identity and role on the server, doctor ownership is checked for doctor-managed resources, health records use ownership/authorization checks with private storage keys, and admin changes are written to an audit log. The admin frontend route is also role-guarded, but the backend remains the security boundary.

### Production security controls

The deployed API uses Helmet security headers, a CORS allowlist for the production frontend and local development, global rate limiting, stricter authentication rate limiting, JSON payload limits, and `trust proxy` configuration for Render. Health checks are exempt from the global limiter so platform monitoring is not throttled.

### Verified payments, not client-trusted success

The payment amount is always computed on the server from the doctor's fee — the client never sends an amount. Checkout success is accepted only after HMAC-SHA256 signature verification (compared with `crypto.timingSafeEqual`), and a Razorpay webhook (`payment.captured` / `payment.failed`, verified against the raw request body) provides a second confirmation path. Both paths are idempotent, so duplicate verifications or webhook deliveries cannot double-confirm an appointment or duplicate notifications. A failed payment leaves the appointment booked and payable again, and every paid appointment gets a deterministic receipt number (`SG-YYYYMMDD-XXXXXX`) with a printable receipt page. The full flow was verified live in Razorpay test mode with a ₹301 booking: book → pay → server verify → Confirmed + Paid badge + payment notification + receipt.

### Real-time updates with honest polling

Appointment status, payment state, the notification bell, and the dashboard update without a page refresh using a shared polling hook: 30-second intervals for notifications and appointments, 60 seconds for the dashboard. Polling pauses when the tab is hidden, resumes immediately when it becomes visible, never overlaps requests, and refreshes silently so cards never flash back to a spinner. Polling was chosen deliberately before WebSockets — it is simpler to operate on free-tier hosting, stays well inside the API rate limits, and the trade-off (updates can lag up to one interval) is stated openly in the limitations.

### ML models with honest metrics

The symptom checker is a RandomForest trained on the public Disease Symptom Prediction dataset (4,920 rows, 131 symptoms after merging a duplicate column, 41 conditions). Duplicates are removed before splitting, and the README and UI both state the caveat plainly: the dataset is small and curated, so its near-perfect held-out score is **not** clinical accuracy. The diabetes-risk model is a Logistic Regression trained on the Pima Indians Diabetes dataset (UCI/NIDDK, 768 rows) with a held-out ROC-AUC of **0.813**; its population limits are documented in the service metrics.

> ⚠️ **Diabetes model is a demo only.** It was trained on the Pima Indians Diabetes dataset (women aged 21+ of Pima Indian heritage). It is not valid for general users or for medical decisions. Emergency symptoms trigger a warning before any result is shown, every prediction carries a disclaimer, and training is reproducible with `ml-service/train.py`, which writes the metrics it measured to `ml-service/models/metrics.json`.

### Tested backend behaviour

The backend suite currently contains **62 passing tests**. It covers security-sensitive and workflow-critical behaviour rather than only happy paths: invalid/expired tokens, role escalation attempts, admin authorization and auditing, doctor application approval, verified-directory rules, schedule validation, concurrent booking, health-record privacy, prescription ownership, notifications, payment signature/webhook verification and idempotency, receipt access control, ML-proxy authentication and degradation, CORS/rate limiting, and ABDM service/route guards.

### Accessible, localized product design

The UI uses large controls, plain-language labels, shared card/badge/empty-state patterns, and Hindi + English translations. The landing-page 3D scene is lazy-loaded and falls back gracefully when WebGL is unavailable or the user prefers reduced motion.

---

## Getting started

### Prerequisites

- Node.js 20 or newer recommended
- npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- A Firebase project with Email/Password authentication enabled
- Optional: Groq API key for the AI assistant
- Optional: Razorpay test-mode keys for payments
- Optional: Python 3.11+ to run the ML service locally
- Optional: ABDM sandbox credentials for ABDM workflows

### 1. Clone the repository

```bash
git clone https://github.com/ammu1348/Swasthgram.git
cd Swasthgram
```

### 2. Configure and run the backend

Create `server/.env` using the variable names below. Never commit real secrets.

```env
PORT=
MONGO_URI=
JWT_SECRET=
FIREBASE_SERVICE_ACCOUNT_JSON=
# Alternative Firebase Admin variables supported by the server:
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

GROQ_API_KEY=
CORS_ORIGIN=

# Razorpay payments (test mode) and ML service
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
ML_SERVICE_URL=
HEALTH_RECORD_STORAGE_DIR=

# Optional ABDM sandbox configuration
ABDM_ENV=
ABDM_GATEWAY_BASE_URL=
ABDM_M4_BASE_URL=
ABDM_CLIENT_ID=
ABDM_CLIENT_SECRET=
ABDM_X_CM_ID=
ABDM_BRIDGE_ID=
ABDM_CALLBACK_URL=
ABDM_HIP_ID=
ABDM_HIU_ID=
ABDM_REQUEST_TIMEOUT_MS=
```

Install dependencies and start the API:

```bash
cd server
npm install
npm run dev
```

The backend runs on `http://localhost:5000` by default. Check it with:

```bash
curl http://localhost:5000/health
```

### 3. Optional: run the ML service

Trained model artifacts are included in `ml-service/models/`, so the service can start immediately. To retrain from the datasets in `ml-service/data/`, run `python train.py` first — it prints the metrics it measured.

```bash
cd ml-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Check it with `curl http://localhost:8000/health`, then set `ML_SERVICE_URL=http://localhost:8000` in `server/.env` and restart the backend. Without `ML_SERVICE_URL`, the `/api/ml` routes return `503` and the rest of the platform works normally.

In production the ML service deploys as its own Render Web Service (root directory `ml-service`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`), and the backend's `ML_SERVICE_URL` points at it. For payments, create Razorpay test-mode keys and a webhook pointing at `https://<your-backend>/api/payments/webhook` with the `payment.captured` and `payment.failed` events.

### 4. Configure and run the frontend

Create `client/client/.env`:

```env
VITE_API_URL=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

For local development, `VITE_API_URL` can point to `http://localhost:5000`.

```bash
cd client/client
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

### 5. Create the first admin

Public registration intentionally creates patient accounts only. After registering the account that should administer the platform, promote it with the owner-run script from the project root:

```bash
node server/scripts/promote-admin.js <registered-email>
```

Run this only against a database you control.

---

## Testing

Run the backend test suite:

```bash
cd server
npm test
```

Current verified result: **62 tests passing**.

ML service endpoint tests (optional):

```bash
cd ml-service
pip install pytest httpx
pytest tests/ -v
```

Check the frontend production build and lint rules:

```bash
cd client/client
npm run build
npm run lint
```

---

## API overview

| Route group | Purpose |
| --- | --- |
| `GET /health` | Backend health check |
| `/api/auth` | Registration, login, Firebase account linking, current user |
| `/api/doctors` | Verified doctor directory, profiles, schedules, generated slots, admin/doctor management |
| `/api/doctor-applications` | Doctor application submission and review workflow |
| `/api/appointments` | Booking, patient/doctor appointment lists, cancel, reschedule, status updates |
| `/api/notifications` | Own notification list, unread count, mark read, mark all read |
| `/api/payments` | Razorpay order creation, payment verification, webhook, payment status, receipt |
| `/api/ml` | Authenticated proxy to the ML service: symptom list, symptom prediction, diabetes-risk prediction |
| `/api/health` | Private health-record upload, list, download, update, delete |
| `/api/medicines` | Medicines and prescription workflows |
| `/api/profile` | Current user's profile |
| `/api/emergency` | Emergency directory |
| `/api/telemedicine` | Telemedicine session listings and management |
| `/api/dashboard` | Role-scoped dashboard statistics and activity |
| `/api/admin` | Admin overview, directories, applications, appointments, catalogue, ABDM status, audit activity |
| `/api/ai`, `/api/chat` | AI health assistant and chat history |
| `/api/abdm/*` | ABDM gateway, M4, record-share, Scan & Pay, and Scan & Register code paths |
| ABDM callback paths | Sandbox callback handlers for record-share, health-information transfer, Scan & Pay, and Scan & Register |

Most application routes require authentication. Doctor, patient, and admin permissions are enforced by backend middleware and ownership checks.

---

## Project structure

```text
Swasthgram/
├── client/
│   └── client/                 # React + Vite frontend
│       ├── public/
│       └── src/
│           ├── components/     # Shared UI, guards, 3D hero, language switcher
│           ├── i18n/           # Hindi and English locale files
│           └── pages/          # Patient, doctor, admin, auth, and feature pages
├── server/                     # Express backend
│   ├── config/                 # Database, Firebase Admin, ABDM configuration
│   ├── controllers/            # API workflow logic
│   ├── middleware/             # Auth, roles, security, ABDM callbacks
│   ├── models/                 # Mongoose schemas
│   ├── routes/                 # REST route groups
│   ├── scripts/                # Owner-run admin and maintenance scripts
│   ├── services/               # ABDM, Razorpay, ML proxy, and health-record storage services
│   ├── test/                   # Backend automated tests
│   └── utils/                  # Booking, authorization, and schedule utilities
├── ml-service/                 # FastAPI ML service (separate Render deployment)
│   ├── data/                   # Public training datasets
│   ├── models/                 # Trained artifacts + measured metrics.json
│   ├── tests/                  # ML endpoint tests
│   ├── main.py                 # Symptom + diabetes-risk prediction API
│   └── train.py                # Reproducible model training
├── docs/
│   └── screenshots/            # README screenshots
├── LICENSE
└── README.md
```

---

## Current status and limitations

Swasthgram is deployed and actively being finished as a production-style portfolio product. Current honest limitations include:

- **Payments run in Razorpay test mode.** The complete flow — order, checkout, signature verification, webhook, receipt — is verified with test payments; collecting real money needs Razorpay live-mode activation. ABDM Scan & Pay code remains separate from the appointment payment gateway.
- **Real-time means polling, not WebSockets.** Notifications, appointments, and the dashboard refresh every 30–60 seconds and pause on hidden tabs, so an update can lag by up to one interval. There is no push notification or live availability stream yet.
- **ML predictions are educational estimates, not diagnoses.** The symptom model is trained on a small curated public dataset, so its held-out score does not represent clinical accuracy; the diabetes model is trained on the Pima dataset and may not generalise to every population. The UI says this wherever a prediction is shown.
- **ABDM is not certified.** Integration code and tests exist and the sandbox organisation review is in progress, but sandbox verification and approval are still pending.
- **Health-record persistence needs production object storage.** Records are private and authorization-checked, but the current deployment must move file storage to a persistent private object store before relying on uploads long term.
- **Emergency support is a directory with call links.** It is not an SOS, ambulance-dispatch, or live-tracking system.
- **The AI assistant is not a doctor.** It provides general information with emergency guidance and a disclaimer; it does not diagnose or replace professional medical advice.
- **Free-tier hosting can cold-start.** The backend and ML service sleep after inactivity on Render's free tier, so the first request — especially the first ML prediction — may take up to a minute.

---

## Roadmap

- [x] Razorpay test-mode consultation payments with server-side order creation, signature verification, webhook handling, and downloadable receipts
- [x] Real-time appointment, notification, and dashboard updates via polling (30–60s, hidden-tab aware)
- [x] Nearby hospital/clinic maps with Leaflet + OpenStreetMap, patient location, distance, and directions
- [x] ML symptom checker and diabetes-risk prediction as a separate Python/FastAPI service, with measured metrics and clear medical disclaimers
- [ ] Razorpay live-mode activation for real payments
- [ ] Evaluate WebSockets (Socket.io) where polling latency actually matters, e.g. live slot availability
- [ ] Show Swasthgram's own verified doctors on the nearby map using clinic coordinates
- [ ] Persistent private object storage for health records
- [ ] ABDM sandbox end-to-end verification once the organisation review is approved
- [ ] More Indian languages, each reviewed for medical wording before release
- [ ] Automated frontend and end-to-end tests for critical patient, doctor, and admin journeys
- [ ] Onboard initial real doctors and collect user feedback before wider launch

---

## Author

**Ammu Kumari**  
GitHub: [@ammu1348](https://github.com/ammu1348)

<!-- TODO: add LinkedIn and portfolio links here when ready.
LinkedIn: https://www.linkedin.com/in/your-profile
Portfolio: https://your-portfolio.example
-->

---

## License

This project is licensed under the [MIT License](LICENSE).
