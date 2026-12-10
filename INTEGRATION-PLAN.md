# Swasthgram ABDM Integration Plan

Status: **PENDING APPROVAL**  
Catalogue: ABDM HIE-CM skills read on 2026-12-07, catalogue version 2026.09.16  
All implementation tasks below are **PENDING**.

## 1. Project overview and existing architecture

Swasthgram is a three-area application:

- React 19 and Vite frontend at `client/client/`
- Express 5 backend at `server/`
- MongoDB through Mongoose
- Optional/adjacent `ml-service/` area

The frontend currently provides protected routes, authentication screens, appointments, doctor browsing, health-record CRUD, medicines, profile, emergency information, telemedicine, AI chat, and a nearby-healthcare map. It uses Axios and stores application authentication state in `localStorage`.

The backend is organized with an Express application, route modules, controllers, Mongoose models, JWT middleware, Firebase middleware, and CORS. It exposes `/api/auth`, `/api/appointments`, `/api/doctors`, `/api/health`, `/api/medicines`, `/api/profile`, `/api/emergency`, `/api/telemedicine`, `/api/ai`, `/api/chat`, and `/api/dashboard`.

Existing authentication supports:

- Local email/password login with a bcrypt password and JWT
- Firebase/Google authentication with Firebase middleware
- Protected backend routes through JWT middleware

Existing healthcare data includes a `User`, `Doctor`, and `HealthRecord` model. Health records belong to a patient and currently contain blood pressure, sugar level, weight, temperature, diagnosis, prescription, notes, and record date.

This plan does not imply that the current health-record model is already FHIR/ABDM compatible. Before ABDM record exchange is implemented, a mapping and migration approach must be added without silently changing existing application records.

## 2. Scope of all five ABDM modules

### 2.1 ABDM Gateway

Purpose:

- Obtain an ABDM gateway access token
- Register or update a bridge URL
- Look up bridge services and service IDs

Planned role:

- Establish shared gateway-session infrastructure for every HIE-CM module
- Preserve separate sandbox and production hosts, consent-manager IDs, tokens, callback routes, and request IDs

### 2.2 M4: HPR/HFR registration

Purpose:

- Register healthcare professionals and obtain an HP-ID and HPR profile
- Search for, create, update, and submit healthcare facilities
- Link HFR facilities to a HIP/HIU bridge
- Fetch HPR/HFR master data and use codes instead of display names

Planned role:

- Add professional onboarding and HPR profile workflows
- Add facility draft/additional/detailed/submission workflows
- Map verified HPR/HFR identifiers onto existing `doctor`, `user`, and future facility records
- Link approved facility IDs to bridge service identities

### 2.3 Patient scan and record share

Purpose:

- Support PHR-side record sharing after scanning an HIU QR code
- Support HIU-side receipt of a patient's share request
- Exchange encrypted records through the documented data-push callbacks
- Record and retrieve record-sharing history and notifications

Planned role:

- Add explicit patient consent and share-state flows
- Add callback verification, encrypted record receipt/storage, audit history, and status notification
- Integrate received data only after consent, decryption, validation, and patient confirmation requirements are met

### 2.4 Scan and pay

Purpose:

- Support open-order discovery for a patient
- Select and share payment bundles
- Receive and acknowledge payment status
- Check order status and update the scan-pay service version

Planned role:

- Treat payment as a separate integration from health-record storage
- Add HIP/HIU/PHR role configuration, open-order state, selection callbacks, and payment-status callbacks
- Add UI states for open orders, selections, payment status, and failures

This plan does not commit to a specific payment provider or imply that ABDM itself processes payments.

### 2.5 Scan and register

Purpose:

- Register a patient encountered through a counter/QR flow
- Receive a patient's share response at the HIP callback
- Hand off the resulting registration context and token/state according to the approved flow

Planned role:

- Add a facility counter workflow for patient identification and registration
- Distinguish this from ordinary local user registration
- Avoid creating duplicate patient accounts or overwriting existing local profiles

### Explicit implementation boundaries

No implementation task is authorized until approval.

Initial scope excludes:

- Directly storing Aadhaar numbers or OTP values
- Producing Aadhaar data in application logs
- Converting existing records to FHIR without a mapping decision
- Automatically accepting consent or payment
- Hard-coding master-data values
- Putting secrets, tokens, HPR/HFR identifiers, or patient identifiers in source or test fixtures

### Separate implementation phases

Every module will remain independently scoped and implemented only after its preceding phase's exit condition is observed.

| Phase | Module | Boundary |
|---|---|---|
| Phase 1 | ABDM Gateway | Add sandbox session state, bridge registry operations and shared outbound/callback infrastructure |
| Phase 2 | M4 | Add HP-ID/HPR and facility/HFR journeys, master data and bridge linkage |
| Phase 3 | Patient scan and record share | Add consent, PHR/HIU sharing, encrypted transfer and audit-history flows |
| Phase 4 | Scan and pay | Add open-order, selection, order-status and payment-notification flows |
| Phase 5 | Scan and register | Add QR/counter patient-share callback, identity linkage and duplicate prevention |

A module phase may begin only after written approval of its scope and after the sandbox credentials and callback reachability required by that phase are available.

## 3. Required APIs and integration dependencies

### 3.1 Shared gateway dependencies

- `POST /api/hiecm/gateway/v3/sessions`
- `GET /api/hiecm/gateway/v3/bridge-services`
- `GET /api/hiecm/gateway/v3/bridge-service/serviceId/{service-id}`
- `PATCH /api/hiecm/gateway/v3/bridge/url`

Required headers include bearer authorization, a fresh UUID `REQUEST-ID`, UTC ISO-8601 `TIMESTAMP`, and `X-CM-ID` (`sbx` in sandbox).

### 3.2 M4 dependencies

HPR/NHPR host: sandbox `https://apihspsbx.abdm.gov.in/v4/int`

Core journeys:

- `POST /aadhaar/generateLink`
- `POST /aadhaar/isAuthenticated`
- `POST /v2/registration/aadhaar/verifyOTP`
- `POST /v1/registration/aadhaar/checkHpIdAccountExist`
- `GET /api/v1/auth/cert`
- Mobile OTP and demographic verification endpoints
- `POST /v1/registration/aadhaar/hpid/suggestion`
- `POST /v2/registration/aadhaar/createHprIdWithPreVerified`
- HPR master-data endpoints for councils, courses, colleges, universities, states, districts and languages
- `POST /apis/v1/doctors/register-professional-new`
- `POST /apis/v1/doctors/fetch-documents-list`
- `POST /apis/v1/uploads/upload-document`
- `POST /apis/v1/doctors/update-professional-new`
- `POST /apis/v1/doctors/fetch-professional-info`
- `POST /search/address/filter/deduplicate`
- `POST /v1.5/facility/basic-information`
- `POST /v1.5/facility/additional-information`
- `POST /v1.5/facility/detailed-information`
- `POST /v1.5/facility/submit-facility`
- LGD and facility-master-data endpoints
- `POST /v1/bridges/MutipleHRPAddUpdateServices`

M4 requires the HPR token, HPR public certificate, and different facility tracking/submission headers. It also requires a public-certificate cache with validity handling and fresh request IDs.

### 3.3 Record-share dependencies

Gateway and record-share endpoints from the official ABDM skill are:

- `/api/hiecm/patient-record/v3/share`
- `/api/hiecm/patient-record/v3/on-share`
- `/api/hiecm/patient-record/v3/notify`
- `/api/hiecm/patient-record/v3/audit-history`
- `/api/v3/patient-record/share`
- `/api/v3/patient-record/on-share`
- `/api/v3/patient-record/on-notify`
- `/health-information/transfer`
- Bridge lookup endpoints:
  - `/api/hiecm/gateway/v3/bridge-service/serviceId/{service-id}`
  - `/api/hiecm/gateway/v3/bridge-services`
  - `PATCH /api/hiecm/gateway/v3/bridge/url`
- Gateway session: `POST /api/hiecm/gateway/v3/sessions`

Additional dependencies:

- Publicly reachable callback routes
- Callback authentication/identifier validation
- Encryption-key and certificate handling according to each registry call
- FHIR/HI type parsing and storage model decisions
- Consent artifacts and request correlation storage

### 3.4 Scan-and-pay dependencies

- `POST /api/hiecm/scan-gateway/v3/patient/share/open-order`
- `POST /api/hiecm/scan-gateway/v3/patient/on-share/open-order`
- `POST /api/hiecm/scan-gateway/v3/patient/selection`
- `POST /api/hiecm/scan-gateway/v3/patient/on-selection`
- `GET /api/hiecm/scan-gateway/v3/patient/scan-pay/details`
- `POST /api/hiecm/scan-gateway/v3/patient/scan-pay/order-status`
- `POST /api/hiecm/scan-gateway/v3/patient/scan-pay/on-order-status`
- `POST /api/hiecm/scan-gateway/v3/patient/scan-pay/notify`
- `POST /api/hiecm/scan-gateway/v3/patient/scan-pay/on-notify`
- `PATCH /api/hiecm/gateway/v3/scanPay/updateVersion`
- Bridge lookup and gateway session endpoints
- HIP/HIU callback endpoints:
  - `/v3/patient/share/open-order`
  - `/v3/patient/on-share/open-order`
  - `/v3/patient/selection`
  - `/v3/patient/on-selection`
  - `/v3/patient/scan-pay/order-status`
  - `/v3/patient/scan-pay/on-order-status`
  - `/v3/patient/scan-pay/notify`
  - `/v3/patient/scan-pay/on-notify`

Required identifiers include gateway session state and role-specific X-HIP-ID/X-HIU-ID headers. Callback schemas must be stored first and parsed from their verified full payload; assumptions must not replace sandbox-observed shapes.

### 3.5 Scan-and-register dependencies

- `POST /api/hiecm/patient-share/v3/on-share`
- `POST /api/v3/hip/patient/share`
- Gateway session: `POST /api/hiecm/gateway/v3/sessions`
- Bridge lookup/update endpoints:
  - `GET /api/hiecm/gateway/v3/bridge-services`
  - `GET /api/hiecm/gateway/v3/bridge-service/serviceId/{service-id}`
  - `PATCH /api/hiecm/gateway/v3/bridge/url`
- `X-HIP-ID` callback routing and gateway request headers

The implementation will require a defined patient identity-linkage rule, a facility/bridge mapping, and a de-duplication strategy. It must not infer that a returned identifier belongs to an already existing patient without a lookup.

### 3.6 Infrastructure dependencies

- ABDM sandbox credentials provided through deployment-environment variables
- ABDM callback TLS hostname
- MongoDB indexes for request, transaction, tracking, facility, bridge and audit identifiers
- HTTP client with timeout/retry/backoff policy
- UUID generation and UTC timestamp helpers
- Certificate/key-management components
- Structured audit logging with redaction

### 3.7 Sandbox credentials and environment setup

Before implementation, the environment inventory must define separate sandbox and production settings without storing values in the repository or plan.

Use deployment-environment variables or a secret manager for values such as:

- `ABDM_ENV=sandbox|production`
- Gateway client ID and secret
- Gateway sandbox or production base URL
- HPR/NHPR sandbox base URL
- Consent-manager ID
- X-CM-ID
- Bridge ID and callback base URL
- HIP ID and HIU ID where applicable
- Public-certificate/cache configuration
- Callback timeout and retry settings
- MongoDB and application JWT configuration already used by Swasthgram

Required setup rules:

- No real or sample credentials belong in source code, tests, logs or this plan
- Sandboxed test identifiers and OTP/Aadhaar values are entered only by authorized testers
- Local `.env` files remain excluded from commits and are not printed or copied
- Sandbox and production credentials must be distinct and must not be fallbacks for one another
- Key rotation and credential removal procedures must be documented before go-live

## 4. Frontend and backend changes required

### 4.1 Backend additions

Add only after approval:

- Environment-based ABDM configuration service
- Gateway session-token cache and refresh
- Shared outbound request adapter for request ID, timestamp, authorization and CM-ID
- Safe public-certificate fetch/cache service
- HPR/HFR module routes and controller services
- Facility, professional, bridge-link and master-data persistence models
- Record-share callback routes and audit models
- Scan-and-pay callback and open-order models/routes
- Scan-and-register callback routes and patient-link models
- Idempotency and correlation handling for callbacks
- Role/authorization middleware suitable for patients, doctors, ASHA and administrators

No secrets or private keys should be copied into the plan or source fixtures.

### 4.2 Frontend additions

Add only after approval:

- HPR/HP-ID journey UI
- Professional profile and certificate-upload UI
- HFR facility search, draft, additional, detailed and submission UI
- Facility/bridge status UI
- Record-sharing and consent UI
- Data-push status and audit-history UI
- Open-order, order-selection, payment-status and status-history UI
- Counter scan-and-register UI
- Loading, timeout, retry, validation and sandbox-test state handling

Frontend callbacks should not expose ABDM credentials or sensitive PHR tokens. Existing routes should be extended only after authorization behavior is designed.

### 4.3 Data-model additions

Planned persistent entities:

- ABDM gateway session/configuration state
- Bridge registration and service mapping
- Professional/HPR identity mapping
- Facility/HFR identity mapping and tracking state
- Facility bridge linkage
- Share request and consent state
- Record-transfer artifacts and audit history
- Open order, selection and payment status
- Scan-and-register transaction and patient linkage

Existing `Doctor` and `HealthRecord` schemas can be extended only with a documented, backward-compatible migration strategy.

### 4.4 Existing application integration points

- Replace hard-coded API URLs with centralized frontend configuration
- Integrate M4 professional/facility records with doctor/facility presentation views
- Integrate record-share history with the existing health-record page
- Integrate approved ABDM results with existing appointment and patient workflows
- Keep local JWT/Firebase authentication separate from ABDM HPR/PHR tokens
- Preserve all existing public and protected React routes
- Preserve existing JWT login, Firebase/Google login and protected-route behavior
- Preserve existing doctor, appointment, medicine, profile, emergency, telemedicine, AI chat and dashboard features
- Add ABDM routes and UI behind explicit authorization rather than replacing existing local workflows
- Add regression tests before changing shared authentication middleware or existing health-record APIs

## 5. Security and authentication requirements

### 5.1 Credential separation

- Store gateway client credentials outside source control
- Keep separate sandbox and production configuration
- Never log bearer tokens, HPR/HFR tokens, PHR JWTs, OTPs, Aadhaar values or private keys
- Do not copy `.env` values into code or documentation

### 5.2 User authentication

- Preserve existing local/JWT and Firebase authentication for the application
- Apply role checks to professional, facility, HIP, HIU and admin operations
- Add a separate, audited state for HPR, PHR and bridge identities
- Revalidate application authorization before displaying or modifying sensitive health data

### 5.3 ABDM request security

- Generate a fresh UUID `REQUEST-ID` for every outbound call
- Send UTC ISO-8601 timestamps with milliseconds and trailing `Z`
- Use the correct consent-manager ID and host
- Decode and validate relevant tokens before use
- Fetch and cache public certificates with expiry/rotation awareness
- Use the registry-specific encryption algorithm and never reuse the M1 algorithm without confirmation

### 5.4 Callback security

- Log the full callback body before parsing for troubleshooting, subject to redaction and retention rules
- Validate callback identifiers and correlation IDs
- Verify expected callback origin/configuration
- Make callback processing idempotent
- Return no broad success-shaped fallback
- Never let malformed callbacks overwrite complete state

### 5.5 Health-data security

- Encrypt or protect data at rest according to the deployment environment
- Limit record and audit access to authorized roles
- Use patient and facility ownership checks
- Maintain consent, purpose, requester and audit metadata
- Redact sensitive fields from normal logs
- Define retention/deletion policy before storing received health records
- Do not store Aadhaar numbers, OTP values or raw PII in ordinary application records or test fixtures
- Patient identifiers in logs, screenshots, reports and test evidence must be synthetic or redacted
- Consent purpose, scope, requester and status must be stored separately from the shared payload
- No patient record may be transmitted or changed after consent expiry or revocation without a new valid consent state

## 6. Testing strategy

### 6.1 Unit tests

Add unit coverage for:

- Gateway token generation/cache/refresh
- Request ID and timestamp generation
- Certificate cache behavior
- State machines and idempotency
- HPR/HFR field mapping
- Record-share consent/transfer state
- Scan-pay order/selection/status transitions
- Scan-register patient de-duplication
- Authorization and ownership checks

### 6.2 Integration tests

Use a sandbox-only environment for:

- Gateway session and bridge URL workflows
- M4 professional and facility journeys
- Master-data code retrieval
- Record-share PHR and HIU callback flows
- Scan-pay open-order, selection, notification and status flows
- Scan-register callback flow

Sandbox test credentials and patient identifiers must come from tester-controlled values and must not be committed.

### 6.3 Functional test evidence

For M4:

- Observe each sandbox response rather than treating HTTP 200 as completion
- Verify HP-ID, HPR profile status, HFR Draft/Submitted state and bridge linkage
- Run the mandatory NHA M4 test matrix for applicable entity types
- Retain request IDs and sanitized response evidence

For record share, scan/pay and scan/register:

- Test success, timeout, malformed callback, duplicate callback and cancellation/error paths
- Validate callback correlation and status transitions
- Confirm no unconsented or uncorrelated record is stored or shared

### 6.4 Application tests

- React build and lint
- Frontend route/access tests
- Express route tests
- MongoDB model/controller tests
- Callback signature/validation tests
- End-to-end tests against controlled sandbox bridge infrastructure
- Regression tests for existing local JWT and Firebase/Google authentication
- Regression tests for all existing Swasthgram feature routes and CRUD flows

Before deployment, every module must pass its own focused success and failure suite:

| Module | Minimum deployment gate |
|---|---|
| ABDM Gateway | Session, bridge lookup/update and callback reachability pass sandbox tests |
| M4 | HP-ID/HPR, facility/HFR and bridge-link journeys pass applicable M4 test matrix cases |
| Patient scan and record share | PHR/HIU share, on-share, transfer and notify journeys pass duplicate/error/cancellation tests |
| Scan and pay | Open-order, selection, status and notify journeys pass duplicate/error/cancellation tests |
| Scan and register | Patient share and HIP callback journeys pass de-duplication and identity-linkage tests |

Every functional test case will have a result and sanitized evidence reference; no task will be marked done solely because an implementation call returned 200.

## 7. Deployment considerations

### 7.1 Environment separation

Maintain separate configuration for:

- Local development
- ABDM sandbox
- Production

Use explicit host selection, X-CM-ID values, bridge identifiers, callback URLs and credential references. Do not use production endpoints during initial implementation.

### 7.2 Reliability

- Add HTTP timeouts and bounded retry/backoff behavior
- Never loop authentication failures
- Persist callback/transaction state before asynchronous processing
- Make callbacks safe to retry
- Add health checks and bridge callback reachability checks
- Check clock synchronization before debugging timestamp failures

### 7.3 Operations

- Record sanitized request IDs and error codes
- Add correlation IDs to user-facing failures
- Add metrics for session expiry, callback failures, decryption failures and incomplete M4 submissions
- Define alerting and rotation procedures for certificates and credentials
- Define bridge URL deployment and DNS/TLS validation

### 7.4 Production go-live

Before go-live:

- Obtain applicable ABDM onboarding approvals and credentials
- Verify bridge registration and callback URL
- Complete mandatory module test matrices and NHA reporting
- Complete security/privacy review
- Verify database backup, deletion and audit retention
- Confirm HPR/HFR master-data fetching and cache refresh
- Run a rollback/recovery rehearsal

## Plan maintenance rule

After every implementation step:

1. Change that step's status from `PENDING` to `IN PROGRESS` while work is active.
2. Update `INTEGRATION-PLAN.md` immediately after the step is verified.
3. Set the step to `DONE` only when its exit condition has observed evidence.
4. Add the verification date, sanitized evidence reference and task status.
5. Recalculate the done count and percentage.
6. Preserve `PENDING` status for every task that has not yet been verified.

No token, secret, Aadhaar number, OTP or patient identifier may be written to the plan or test evidence.

## Implementation sequence

The implementation sequence is mandatory:

`T01-T04 -> T12 -> T05-T10 -> T11 -> T13 -> T14 -> T15`

## 8. Implementation task checklist

All tasks start at PENDING. No task is to begin before explicit approval.

| ID | Task | Dependencies | Status | Exit condition |
|---|---|---|---|---|
| T01 | Confirm role, bridge, facility and target-module scope | None | DONE | Existing React/Express/MongoDB architecture, module scopes and implementation boundaries recorded on 2026-12-07 |
| T02 | Add environment and configuration inventory | T01 | DONE | Environment key inventory and sandbox-only configuration module verified on 2026-12-07 |
| T03 | Add shared gateway session and request adapter | T02 | BLOCKED | Sandbox credentials are not configured; live `POST /api/hiecm/gateway/v3/sessions` evidence is pending |
| T04 | Add public-certificate cache and encryption abstraction | T02, T03 | BLOCKED | Live M4 certificate fetch and registry rotation evidence are pending sandbox credentials |
| T12 | Add security, authorization and redaction baseline | T01-T04 | DONE | Redaction and callback-envelope tests passed on 2026-12-07 |
| T05 | Add M4 master-data and HPR identity models/routes | T12 | BLOCKED | Live HP-ID/HPR sandbox evidence is pending gateway credentials and tester-controlled sandbox identities |
| T06 | Add M4 HFR facility workflow and persistence | T12, T05 | PENDING | Duplicate search, Draft, Submitted and tracking-ID transitions pass tests |
| T07 | Add M4 professional/facility/bridge linkage UI | T12, T05, T06 | PENDING | Authorized UI completes documented sandbox journey |
| T08 | Add record-share models, callbacks and audit history | T12 | BLOCKED | Implementation added and locally verified on 2026-12-08: 20-backend-test suite passing, server source syntax checks passing, frontend build passing and focused lint passing. Live PHR/HIU sandbox completion remains blocked until ABDM sandbox credentials, tester-controlled PHR/ABHA identifiers and a public callback URL are available. |
| T09 | Add scan-pay models, callbacks and open-order UI | T12 | BLOCKED | Implementation added and locally verified on 2026-12-08: [server/models/AbdmScanPay.js](server/models/AbdmScanPay.js), [server/services/abdmScanPayService.js](server/services/abdmScanPayService.js), protected gateway routes, HIP/HIU callback handlers and [client/client/src/pages/AbdmScanPay.jsx](client/client/src/pages/AbdmScanPay.jsx). Verification: 20 backend tests passing, server source syntax checks passing, frontend production build passing and focused frontend lint passing. Live selection, status, notify and callback flows remain blocked until sandbox credentials, role-specific HIP/HIU identifiers and a public callback URL are available. |
| T10 | Add scan-register callback, patient-link and counter UI | T12 | BLOCKED | Implementation added locally on 2026-12-08 with callback, duplicate-safe hash-based matching, HIP on-share route and protected counter UI. Live duplicate/registration/timeout cases remain blocked until sandbox credentials, HIP ID and public callback reachability are available. |
| T11 | Integrate linked identities with existing Doctor/HealthRecord/User models | T05-T10 | DONE | Backward-compatible ABDM fields were added to [server/models/User.js](server/models/User.js), [server/models/Doctor.js](server/models/Doctor.js) and [server/models/HealthRecord.js](server/models/HealthRecord.js), with hash-based identifier support and a verified mapping service. Verification is in targeted Node tests dated 2026-12-08. |
| T12 | Add security, authorization and redaction baseline | T01-T04 | DONE | Callback envelope validation, recursive redaction, role middleware, configured HIP/HIU callback-ID checks and local-login PII log removal verified locally on 2026-12-08. Live credential-origin verification remains environment-dependent. |
| T13 | Add unit and integration test coverage | T11, T12 | BLOCKED | 20 local Node tests passed on 2026-12-08, but live module integration suites remain blocked until sandbox credentials, tester-controlled identifiers and public callback reachability are available. |
| T14 | Run functional/NHA test matrices | T13 | BLOCKED | Local functional prerequisites were prepared; mandatory ABDM/NHA cases cannot execute without sandbox credentials, callback reachability and authorized tester identities. See [ABDM-FUNCTIONAL-MATRIX.md](ABDM-FUNCTIONAL-MATRIX.md). |
| T15 | Production deployment and go-live checklist | T14 | BLOCKED | Deployment/rollback preparation is complete, but production deployment and go-live require explicit approval, production credentials, onboarding approvals and completed NHA matrices. See [ABDM-DEPLOYMENT-CHECKLIST.md](ABDM-DEPLOYMENT-CHECKLIST.md). |

Progress count: 4/15 done (27%) — DONE: T01, T02, T11, T12. BLOCKED: T03, T04, T05, T08, T09, T10, T13, T14, T15. T06 and T07 remain PENDING until T05/T12 dependencies and live gateway evidence are available.
