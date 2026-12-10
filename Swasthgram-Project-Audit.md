# Swasthgram Complete Project Audit

Audit date: 2026-12-08
Scope: actual repository code inspected; no source files modified.

## 1. Executive assessment

Swasthgram is a functional CRUD-oriented healthcare prototype with React/Vite, Express, MongoDB, Firebase/JWT authentication and a Groq-backed chatbot. It already covers the main local workflows, but it is not production-ready:

- The frontend has many implemented pages and protected routes.
- The backend has working local JWT and Firebase account flows.
- Doctor, appointment, health, medicine, profile, emergency and telemedicine CRUD is present.
- The ABDM work is extensive but credential-dependent and only partially completed.
- Availability, payment, consent, medical-data validation and production security need substantial work.
- The project lacks application-wide integration tests and has frontend lint failures.
- The FastAPI/Python ML service does not currently exist as an implementation in the repository.

## 2. Frontend audit

### Completed pages and features

The route tree in [App.jsx](client/client/src/App.jsx) exposes:

- Public home, login, registration and password-reset routes.
- Protected dashboard, appointments, doctor directory/profile, health records, medicines, profile, emergency contacts and telemedicine routes.
- AI chatbot and AI history routes.
- ABDM scan-and-pay and scan-and-register routes.
- Nearby healthcare map.

Reusable/major UI areas include:

- Public landing sections in [Home.jsx](client/client/src/pages/Home.jsx).
- Authentication and protected-route handling.
- Dashboard cards and navigation.
- CRUD screens for core healthcare features.
- Responsive Tailwind utility layouts for many cards, grids and tables.

### Responsive-design status

There is some responsive work (`sm`, `md`, `lg`, wrapped flex layouts and responsive grids), but it is inconsistent:

- Several fixed-size tables require horizontal overflow rather than mobile cards.
- Navigation and action menus vary across pages.
- Some pages use full-width desktop tables or wide grids.
- Search/filter groups are manually repeated instead of being standardized.
- Loading, empty, error and confirmation UX are not consistent.

### UI/UX inconsistencies

- API URLs are mostly hard-coded to `http://localhost:5000` instead of using the centralized `API_BASE_URL`.
- Alerts and `window.confirm` are used extensively instead of reusable toasts/modals.
- Console logging and browser alerts are inconsistent with normal UI error patterns.
- Loading indicators vary from text-only to absent states.
- Error text and HTTP status handling are inconsistent.
- Action buttons are repeated without shared components.
- The public navbar is not part of a consistent authenticated application shell.
- AI chat and history have separate layouts and API access patterns.
- Doctor cards combine navigation and nested booking actions.
- No global 404/not-found route is registered.
- No route-level loading or retry experience exists.

### Missing frontend pages

Potentially missing or incomplete user-facing pages include:

- 404/not-found page.
- Privacy policy and medical-data consent pages.
- Terms/disclaimer page.
- Notification center.
- Doctor availability calendar and slot selection.
- Payment result, refund and receipt pages.
- Scan-pay order status and result history UI.
- Record-share consent and audit-history UI.
- ABDM HPR/HFR professional/facility UI.
- Admin moderation, verification and reporting dashboard.
- Password-change page (forgot-password exists).
- Global medication appointment reminders.
- Offline/error states and route-level fallback UI.

## 3. Backend API audit

### Core APIs present

The backend registers:

- `/api/auth`
- `/api/appointments`
- `/api/doctors`
- `/api/health`
- `/api/medicines`
- `/api/profile`
- `/api/emergency`
- `/api/telemedicine`
- `/api/dashboard`
- `/api/ai`
- `/api/chat`
- ABDM gateway, M4, record-share, scan-pay and scan-register routes

### Authentication

The existing authentication design is sound as a prototype:

- Local registration and bcrypt password hashing.
- JWT login and protected JWT middleware.
- Firebase ID-token verification.
- Firebase/Google account registration and login.
- Verified-email MongoDB account linking for existing users.
- Protected frontend route validation.

Observed concerns:

- ProtectedRoute decodes JWT locally and separately calls `/api/auth/me`; it does not verify a signature in the browser, but the server remains authoritative.
- There is no token refresh/short-lived access-token and refresh-token strategy.
- The frontend stores application JWT in `localStorage`, so XSS protection and CSP are important.
- Login registration accepts a caller-supplied role for local registration, allowing role escalation if the role is not restricted by server policy.
- Firebase account linking preserves existing IDs and password records.
- CORS is open with `app.use(cors())`.
- No rate limiting or brute-force protection was found.
- No security headers package or explicit CSP configuration was found.
- No session/audit log for authentication events was found.
- `/test-user` remains a public diagnostic route and exposes a list of users after removing password fields.

### API validation and error handling

Common issues:

- Many controllers use destructuring but do little schema validation.
- Object IDs may not be validated consistently before Mongoose queries.
- Dates and times are strings in appointment/telemedicine flows.
- Several catch blocks return generic `500` or `Server Error`.
- Raw Mongoose/errors may be returned in some registration paths.
- No centralized error middleware, error codes or correlation IDs.
- No request pagination or sort limits in many list APIs.
- No request body size policy beyond Express defaults.
- No consistent HTTP status conventions.
- No API-level ownership checks for every mutation route.

## 4. Models and data sources

### Doctor directory

The current doctor source is the MongoDB `Doctor` model and the local CRUD API. There is no seed/import implementation verified in the repository. Doctors can be created through `/api/doctors/add` and modified/deleted through authenticated routes.

The doctor model contains:

- Name
- Hospital
- Specialization
- Experience
- Fee
- Available days
- Available time
- City
- State
- Status

The doctor API only returns `status: "Available"`.

### Doctor-data findings

- No external doctor registry or authoritative data source is implemented.
- No hospital/facility verification service is present.
- No HPR/HFR data source is wired into normal doctor presentation.
- The public doctor directory is not protected, while create/update/delete routes permit any valid JWT user because there is no role middleware on those routes.
- ABDM-linked fields exist but are not yet integrated into normal doctor workflows.
- No doctor slot model or real availability schedule exists.

## 5. Appointment booking and availability

### Completed

- Appointment model, booking, list and cancellation APIs exist.
- Booking verifies that the selected doctor exists.
- Appointment is linked to the authenticated patient and doctor.
- Cancellation ownership is checked.
- Frontend sends doctor, date and time and navigates to the appointment list.

### Bugs and incomplete logic

- Date and time are stored as strings.
- No past-date validation exists.
- No availability-days or real slot validation exists.
- No duplicate-slot prevention exists.
- No booking transaction/locking exists.
- No confirmed/reschedule/complete workflow exists.
- No payment or deposit connection exists.
- No doctor-side appointment queue exists.
- Doctor creation/update endpoints do not enforce doctor/admin role authorization.
- There is no cancel cutoff, waitlist or capacity limit.
- There is no timezone or DST-safe scheduling model.
- The `availableDays`/`availableTime` fields do not generate selectable slots.
- Status lacks completed and no-show states.

## 6. AI chatbot and planned ML service

### Existing chatbot

The chatbot uses Groq SDK in the Express backend and stores conversations in MongoDB:

- The user message is authenticated with JWT.
- Conversation IDs are generated with `crypto.randomUUID()`.
- Prior conversation messages are retrieved for context.
- Emergency keywords trigger an immediate emergency warning.
- Keyword detection recommends a specialist and queries available doctors.
- General responses are generated by Groq.
- Chat history and delete APIs exist.

### Existing issues

- Keyword emergency detection is not a reliable clinical triage system.
- Specialist matching is a small hard-coded keyword map.
- The system prompt is not a substitute for clinical governance or escalation rules.
- Groq availability/API behavior is external and has no circuit breaker or provider fallback.
- The backend exposes raw provider errors only as a generic service-unavailable response.
- AI context is limited to 10 MongoDB records and reverses them locally.
- AI output is not structurally validated.
- There is no moderation, prompt-injection defense or content policy.
- There is no audit classification for safety, emergency or medical advice.
- There is no consent/disclaimer at chat entry or data-retention policy.
- The frontend chat can have stale location-state hook dependencies.
- The AI doctor recommendation may present MongoDB records, but it does not verify clinical authorization or availability slots.

### Planned FastAPI ML service

No `ml-service` implementation was found. It is not a usable service, and no FastAPI app, manifest or route was verified.

The Groq integration is currently separate from FastAPI. FastAPI should remain a new service only after the ML contract and fallback behavior are defined.

## 7. Payment gateway readiness

Payment readiness is not present as an actual payment provider integration:

- No Razorpay, Stripe, UPI SDK or payment-provider abstraction was found.
- No payment order creation or signature verification exists.
- No webhook signature validation exists.
- No refund, settlement or reconciliation model exists.
- No payment amount calculation or server-side fee validation exists.
- The existing ABDM scan-pay module stores payment states and calls gateway routes, but this is pending credentialed live integration.
- It must not be treated as a real payment system until a compliant provider is selected and tested.
- The frontend ABDM scan-pay screen is not a payment gateway UI.

## 8. ABDM implementation audit

The implementation status is recorded in [INTEGRATION-PLAN.md](INTEGRATION-PLAN.md).

### Completed implementation evidence

- Gateway/configuration inventory and sandbox-only guards.
- Request UUID/timestamp support.
- Certificate service skeleton and cache abstraction.
- M4 service skeleton.
- Record-share persistence and callback routes.
- Scan-pay model, service, routes and callbacks.
- Scan-register model, callback and counter UI.
- User/Doctor/HealthRecord ABDM mapping fields.
- Callback redaction and role middleware.
- 20 local ABDM/backend tests.

### Blocked or incomplete

- T03 live gateway sessions: sandbox credentials missing.
- T04 live certificate fetch/rotation: depends on T03 and credentials.
- T05 M4/HPR: credentials/tester identities missing.
- T06 M4 facility workflow: not implemented completely.
- T07 M4 UI: pending M4 service state.
- T08 record share: live callbacks blocked.
- T09 scan pay: live callbacks blocked.
- T10 scan register: live callback testing blocked.
- T13 live integration suites: blocked.
- T14 NHA functional matrices: blocked.
- T15 production deployment/go-live: blocked and not approved.

### ABDM implementation issues

- Several callback routes depend on MongoDB state and a public callback URL.
- Callback origin/signature verification is not implemented as a cryptographic bridge verification.
- Encrypted transfer storage/decryption must not be considered complete from callbacks alone.
- M4 HPR/Aadhaar flows require confirmed official journeys and authorization.
- Frontend record-share consent/history UI is incomplete.
- Scan-pay payment bundle URLs and payment actions require an actual payment provider and sandbox approval.
- No tested public callback reachability or live session evidence exists.

## 9. Security, validation and error-handling audit

### Positive controls

- bcrypt password hashing.
- JWT verification middleware.
- Firebase ID-token verification.
- MongoDB ownership checks in health and appointment controllers.
- Sensitive-key redaction helper.
- Sandbox-only ABDM guards.
- `.gitignore` includes environment and Firebase service-account files.
- Mongoose user password is selected out of `/api/auth/me`.

### High-priority findings

1. Doctor add/update/delete routes lack role authorization.
2. Local registration accepts caller-supplied role.
3. Open CORS policy.
4. No rate limiting or brute-force controls.
5. Public `/test-user` route is unsafe for deployment.
6. Firebase service-account file exists locally and must remain secret and uncommitted.
7. Tokens are stored in `localStorage`.
8. No security headers/CSP configuration.
9. No centralized API validation middleware.
10. No structured audit log or error correlation ID.
11. Callback logging should remain redacted and avoid raw tokens/ABHA identifiers.
12. No encryption-at-rest policy or key management for sensitive health data.
13. No consent and retention lifecycle in existing local health records.
14. Raw provider/database errors can be returned or logged in several paths.

## 10. Tests and build audit

### Backend tests

The existing suite contains 20 Node test cases under [server/test](server/test), all ABDM/config/security-focused.

Result observed:

- 20 tests passed.
- No MongoDB integration tests were found.
- No end-to-end Express route tests were found.
- No local JWT/Firebase regression suite was found.
- No doctor/appointment/health CRUD suite was found.
- No chatbot suite was found.
- No payment suite was found.

### Frontend build

The Vite production build succeeded in the audit run.

Build warnings:

- Main JS bundle is approximately 666 KB.
- Hero asset is approximately 1.85 MB.
- Code splitting and asset optimization are not used effectively.

### Frontend lint

The full lint run failed with:

- 15 errors.
- 8 warnings.
- The errors include React Hook ordering/dependency issues in multiple edit/list pages.
- AI history and AI chat have effect-hook issues.
- Many list/edit pages call functions in `useEffect` before function declaration or omit dependencies.

## 11. Existing bugs and defects

1. Full frontend lint is failing.
2. Many React pages call functions before declaration in `useEffect`.
3. AI history fetch is invoked from an effect and creates lint/set-state warnings.
4. Public and protected API base URLs are inconsistent.
5. Several pages use hard-coded `localhost:5000`.
6. Appointment cancel API is implemented as `PATCH`, but route consumers should follow one consistent convention.
7. Appointment booking allows past dates, duplicate slots and unavailable times.
8. Appointment status lacks completed/no-show/rescheduling states.
9. Doctor add/update/delete routes lack role checks.
10. Local registration role can be caller-controlled.
11. `/test-user` is publicly exposed.
12. CORS is unrestricted.
13. AI history effect and doctor fetch hooks need dependency cleanup.
14. There is no route-level 404 page.
15. Full application lint/build CI is not present.
16. Bundle and image asset sizes are large.
17. No backend central error middleware.
18. Callback and outbound ABMD processing lacks live proof and cryptographic origin validation.
19. HPR/HFR/M4 UI and workflows are incomplete.
20. No real payment provider integration or webhook verification exists.

## 12. Duplicate components and APIs

### Duplicate or ambiguous frontend areas

- Two Navbar implementations: [components/Navbar.jsx](client/client/src/components/Navbar.jsx) and [Navbar/Navbar.jsx](client/client/src/Navbar/Navbar.jsx).
- [Home.jsx](client/client/src/pages/Home.jsx) is the route target; [pages/Home/Home.jsx](client/client/src/pages/Home/Home.jsx) is an empty/duplicate candidate and is not imported.
- Nested placeholder/component directories appear in the frontend:
  - `src/components/Hero/`
  - `src/components/Hero/Features/`
  - `src/components/Hero/Footer/`
  - `src/pages/Home/`
  - `src/pages/client/src/pages/`
- Duplicate/legacy AddHealthRecord path candidate exists under `src/pages/client/src/pages/AddHealthRecord.jsx`.
- Public and authenticated navbar implementations are not unified.

### Duplicate API patterns

- Authentication has separate local and Firebase controllers, which is intended but could be unified behind a single auth service.
- AI chat and chat history have separate controllers/routes, but both share ownership and MongoDB conversation state.
- Doctor API has multiple UI edit/add flows but one backend controller.
- Multiple frontend pages call Axios directly instead of sharing an API client/interceptor.
- Auth state is stored in `localStorage` and manually managed across many pages.
- Some feature pages duplicate loading/error/button patterns.

The audit did not find duplicate route registrations for the core Express modules, but it found duplicated frontend organization and repeated HTTP logic.

## 13. Recommended folder structure

Keep the current implementation intact and reorganize incrementally:

```text
Swasthgram/
  client/client/src/
    app/
      App.jsx
      routes.jsx
    auth/
      firebase.js
      authStorage.js
    features/
      appointments/
      ai/
      abdm/
      doctors/
      emergency/
      health-records/
      medicines/
      profile/
      telemedicine/
    components/
      layout/
      feedback/
      forms/
      common/
    services/
      apiClient.js
      authApi.js
      doctorApi.js
    hooks/
    test/
  server/
    src/
      app.js
      config/
      middleware/
      modules/
        auth/
        appointment/
        doctor/
        health/
        medicine/
        profile/
        emergency/
        telemedicine/
        ai/
        abdm/
      models/
      services/
      utils/
      test/
  ml-service/
    app/
    tests/
  docs/
  infra/
```

The existing files can remain until imports are migrated, avoiding interruption of ABDM or CRUD workflows.

## 14. Dependencies between modules

Critical dependency order:

1. Auth and role middleware.
2. User and profile model normalization.
3. Doctor verification and availability model.
4. Appointment slot engine.
5. Health-record validation and consent.
6. Payment provider service.
7. AI safety and provider abstraction.
8. ABDM gateway and credential readiness.
9. M4 identity/facility workflows.
10. Record-share and scan-pay.
11. Scan-register identity-linking.
12. Integration tests and NHA/sandbox matrices.
13. Production deployment and go-live approval.

Module dependencies:

- Dashboard depends on Doctor, Appointment, ChatHistory, Medicine and HealthRecord.
- AI recommendations depend on Doctor records.
- Appointments depend on User, Doctor and availability.
- Telemedicine depends on appointment/profile/doctor state.
- Health records depend on User and consent metadata.
- Doctor/HPR/HFR features depend on ABDM M4 state.
- Record share depends on gateway, callback, consent and public certificate infrastructure.
- Scan pay depends on gateway, HIP/HIU configuration and a payment provider.
- Scan register depends on callback infrastructure and duplicate-safe User identity matching.
- Production deployment depends on credentials, onboarding, tests and explicit approval.

## 15. Prioritized implementation roadmap

### P0 — Security and stability

1. Restrict local registration roles.
2. Add role checks to doctor CRUD and sensitive routes.
3. Remove or protect `/test-user`.
4. Configure environment-specific CORS and security headers.
5. Add rate limiting and login brute-force protection.
6. Add centralized validation and error middleware.
7. Separate service-account and `.env` secrets securely.
8. Replace raw database/provider error responses.
9. Add auth and callback correlation/audit logs.

### P1 — Regression correctness

1. Fix all React Hook lint errors.
2. Centralize the frontend API client and remove hard-coded URLs.
3. Add 404 and route fallback handling.
4. Standardize loading, error and confirmation components.
5. Add JWT/Firebase/MongoDB regression tests.
6. Add doctor, appointment, health, medicine and chat API tests.
7. Add route smoke tests and frontend component tests.

### P2 — Healthcare core

1. Add doctor verification and role-aware administration.
2. Introduce real doctor availability schedules and slots.
3. Add past-date and duplicate-slot validation.
4. Add appointment capacity, reschedule and cancellation rules.
5. Add appointment confirmation and completion states.
6. Add health-record consent and FHIR mapping decisions.
7. Add data retention and deletion workflows.

### P3 — AI and ML

1. Define a FastAPI health-assistant contract.
2. Separate provider abstraction from controllers.
3. Add safety moderation and emergency escalation classification.
4. Replace brittle keyword-only specialist detection with structured triage metadata.
5. Add provider timeout, fallback and retry rules.
6. Add AI audit and consent model.
7. Add model/evaluator tests before clinical-facing features expand.

### P4 — Payments

1. Select a supported payment provider and secure server-side SDK.
2. Implement order creation, signature verification and webhooks.
3. Implement refunds and reconciliation.
4. Add payment result and receipt UI.
5. Add idempotency and duplicate webhook protection.
6. Integrate scan-pay only after provider and ABDM sandbox requirements are complete.

### P5 — ABDM and clinical exchange

1. Obtain gateway credentials and public callback URL.
2. Complete live T03/T04/T05 evidence.
3. Complete M4 test matrix and HFR workflows.
4. Complete record-share consent and encrypted transfer proof.
5. Complete scan-pay sandbox journeys.
6. Complete scan-register duplicate and identity-linkage proof.
7. Run all NHA matrices and security/privacy review.
8. Prepare and approve production go-live; do not deploy by default.

## 16. Final readiness statement

The project should currently be classified as a **development prototype with a partial ABDM implementation**, not a healthcare production product.

It is suitable for continued feature development after P0/P1 stabilization. It is not suitable for real patient use, real payments or live ABDM processing until credentialed integration, clinical safety review, secure identity/consent controls and production testing are completed.
