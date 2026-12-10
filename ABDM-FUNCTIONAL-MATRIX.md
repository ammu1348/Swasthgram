# ABDM Functional and NHA Test Matrix

Date prepared: 2026-12-08

## Local verification completed

| Area | Evidence | Result |
|---|---|---|
| Backend unit and guard tests | Node test runner; 20 tests | PASS |
| Server source syntax | Node syntax checks excluding dependencies | PASS |
| Frontend production build | Vite build | PASS |
| ABDM frontend focused lint | 2 scan-pay/register pages, Dashboard and App | PASS |
| Credential prohibition | Gateway and M4 services require sandbox configuration and credentials | PASS |

## External test cases

No live case was executed. Each case is blocked until the required credentials and public callback URL are configured.

| Module | Required case | Status | Required external evidence |
|---|---|---|---|
| Gateway | Create sandbox session | BLOCKED | Sanitized HTTP response and REQUEST-ID |
| Gateway | Bridge lookup | BLOCKED | Bridge service response and sanitized REQUEST-ID |
| Gateway | Bridge URL update | BLOCKED | Callback reachability result |
| M4 | HP-ID/HPR journey | BLOCKED | Tester-controlled sandbox response and sanitized HPR evidence |
| M4 | HFR Draft/Duplicate/Submitted transitions | BLOCKED | Facility tracking and submitted-state evidence |
| M4 | M4 master-data and bridge linkage matrix | BLOCKED | Applicable NHA M4 matrix record |
| Record share | PHR share and on-share callback | BLOCKED | Correlated callback REQUEST-ID pair |
| Record share | HIU transfer and notify callbacks | BLOCKED | 202 callback receipt and status callback |
| Record share | Duplicate, malformed, cancellation and timeout paths | BLOCKED | Sanitized evidence for each result |
| Scan and pay | Open order and selection | BLOCKED | Correlated open-order/selection callback IDs |
| Scan and pay | Status and notify | BLOCKED | Status callback and acknowledgement |
| Scan and pay | Duplicate, malformed, cancellation and timeout | BLOCKED | Sanitized evidence for each result |
| Scan and register | HIP profile-share callback | BLOCKED | HIP callback, duplicate result and on-share response |
| Scan and register | Identity duplicate and timeout | BLOCKED | No duplicate local account creation |
| Existing application | JWT, Firebase, MongoDB CRUD and protected routes | PENDING focused live run | Test log for local and Firebase flows |

## Rules for execution

- Use only tester-controlled sandbox identifiers.
- Never commit secrets, OTPs, Aadhaar numbers or patient identifiers.
- Record only sanitized REQUEST-ID, correlation ID and error code.
- 202 responses are receipts, not completion evidence.
