# Swasthgram

**A full-stack digital healthcare platform for verified doctors, appointment booking, health records, prescriptions, notifications, and admin-managed care workflows.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-swasthgram.vercel.app-16a34a?style=for-the-badge)](https://swasthgram.vercel.app)
[![Backend API](https://img.shields.io/badge/Backend%20API-Render-2563eb?style=for-the-badge)](https://swasthgram-4bx8.onrender.com/health)
[![Backend Tests](https://img.shields.io/badge/Backend%20Tests-55%20passing-brightgreen?style=for-the-badge)](#testing)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase%20Auth-FFCA28?logo=firebase&logoColor=black)

> **Live app:** https://swasthgram.vercel.app  
> **Backend health check:** https://swasthgram-4bx8.onrender.com/health  
> **Repository:** https://github.com/ammu1348/Swasthgram

Swasthgram is built for patients, doctors, and administrators in one role-based system. Patients can discover verified doctors and book real schedule-based appointment slots; doctors manage profiles, availability, appointments, and prescriptions; administrators verify doctor applications and operate the platform from an audited admin panel.

The interface is designed to stay understandable for first-time digital users: simple wording, large touch targets, labelled actions, empty states instead of fabricated data, and Hindi + English language support.

---

## Screenshots

![Swasthgram landing page with 3D healthcare hero](docs/screenshots/landing.png)

<!-- TODO screenshots: add the files below, then remove the comment markers around each image line.
![Patient dashboard](docs/screenshots/dashboard.png)
![Verified doctor directory](docs/screenshots/doctors.png)
![Appointment booking with available slots](docs/screenshots/booking.png)
![In-app notifications](docs/screenshots/notifications.png)
![Admin panel](docs/screenshots/admin.png)
-->

---

## Features

### For patients

- Register and sign in with Firebase Auth; application role is resolved from the backend database.
- Search and filter verified doctors by name, specialization, hospital, and location fields.
- View doctor profiles, consultation details, weekly availability, and generated appointment slots.
- Book, cancel, and reschedule appointments with protection against double-booking the same active slot.
- Receive in-app notifications for booking, cancellation, rescheduling, doctor-application updates, and new prescriptions.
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
- Responsive React interface with a shared design system and accessible, mobile-friendly controls.
- Code-split Three.js 3D hero on the landing page, with WebGL and reduced-motion fallbacks.
- Hindi + English internationalization with i18next.
- Security hardening: Helmet headers, CORS allowlist, global and authentication rate limits, JSON body-size limits, and proxy-aware client IP handling on Render.
- 55 automated backend tests covering authentication, authorization, booking concurrency, doctor verification, schedules, health-record privacy, prescriptions, notifications, security middleware, admin operations, and ABDM code paths.
- ABDM integration code for gateway, M4, record-share, Scan & Pay, and Scan & Register workflows. **Sandbox verification is still in progress; Swasthgram is not ABDM-certified and does not claim ABDM approval or compliance.**
- Deployed frontend on Vercel, backend on Render, and database on MongoDB Atlas, with auto-deploy on push to `main`.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios |
| UI / experience | i18next + react-i18next, Three.js, React Three Fiber, Recharts |
| Backend | Node.js, Express 5, REST APIs |
| Database | MongoDB with Mongoose |
| Authentication | Firebase Auth, Firebase Admin SDK, JWT, role-based authorization |
| AI | Groq API for the health assistant, with pre-model emergency-symptom detection |
| File handling | Multer with type/size validation and private health-record storage |
| Security | Helmet, express-rate-limit, CORS allowlist, request-size limits |
| Testing | Node.js built-in test runner, MongoDB Memory Server for database-backed tests |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas (database) |
| Health interoperability | ABDM gateway/M4/record-share/scan workflows — sandbox integration in progress |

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
    Controllers -.->|Sandbox integration in progress| ABDM[ABDM sandbox services]

    API --> Notify[Best-effort notification writer]
    Notify --> Mongo
```

The frontend is a single-page application. The Express API owns authorization, booking rules, schedule generation, notification creation, audit logging, and all database access. Firebase handles identity sign-in, while Swasthgram's database remains the source of truth for each user's application role.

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

### Tested backend behaviour

The backend suite currently contains **55 passing tests**. It covers security-sensitive and workflow-critical behaviour rather than only happy paths: invalid/expired tokens, role escalation attempts, admin authorization and auditing, doctor application approval, verified-directory rules, schedule validation, concurrent booking, health-record privacy, prescription ownership, notifications, CORS/rate limiting, and ABDM service/route guards.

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

### 3. Configure and run the frontend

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

### 4. Create the first admin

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

Current verified result: **55 tests passing**.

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
│   ├── services/               # ABDM and health-record storage services
│   ├── test/                   # Backend automated tests
│   └── utils/                  # Booking, authorization, and schedule utilities
├── docs/
│   └── screenshots/            # README screenshots
├── LICENSE
└── README.md
```

---

## Current status and limitations

Swasthgram is deployed and actively being finished as a production-style portfolio product. Current honest limitations include:

- **Payments are not integrated yet.** Consultation payment is on the roadmap; ABDM Scan & Pay code is separate from a general appointment payment gateway.
- **Updates are request/response based.** In-app notifications exist, but live push/real-time synchronization is not implemented yet.
- **ABDM is not certified.** Integration code and tests exist, but live sandbox verification and approval are still pending.
- **Health-record persistence needs production object storage.** Records are private and authorization-checked, but the current deployment must move file storage to a persistent private object store before relying on uploads long term.
- **Emergency support is a directory with call links.** It is not an SOS, ambulance-dispatch, or live-tracking system.
- **The AI assistant is not a doctor.** It provides general information with emergency guidance and a disclaimer; it does not diagnose or replace professional medical advice.
- **Free-tier hosting can cold-start.** The first backend request after inactivity may take longer than subsequent requests.

---

## Roadmap

- [ ] Razorpay test-mode consultation payments with server-side order creation, signature verification, and webhook handling
- [ ] Real-time appointment, availability, notification, and admin updates, starting with polling and evaluating WebSockets where justified
- [ ] Nearby doctor/hospital maps using verified clinic coordinates and patient location permission
- [ ] ML symptom checker and health-risk prediction as a separate Python/FastAPI service, evaluated on real input data with clear medical disclaimers
- [ ] Persistent private object storage for health records
- [ ] ABDM sandbox end-to-end verification with official credentials and callback testing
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
