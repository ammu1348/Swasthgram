# ABDM Deployment and Rollback Checklist

Status: NOT APPROVED FOR DEPLOYMENT

No production deployment or official ABDM request is authorized by this repository state.

## Deployment prerequisites

- [ ] Written production go-live approval
- [ ] ABDM onboarding approval and production credentials
- [ ] Separate production secret-manager entries
- [ ] Production callback DNS/TLS hostname reachable
- [ ] Bridge URL registered and verified
- [ ] MongoDB backup and recovery rehearsal passed
- [ ] Audit retention/deletion policy approved
- [ ] Consent, decryption and patient confirmation policy reviewed
- [ ] HPR/HFR master-data refresh operational
- [ ] Mandatory M4 and module NHA matrices passed
- [ ] Rollback owner and recovery contact assigned

## Environment separation

- Sandbox and production host values must remain distinct.
- `ABDM_ENV=production` must never enable while sandbox credentials are present.
- Production credentials must not exist in source, logs, tests or this plan.
- JWT and Firebase secrets remain separate from ABDM tokens.

## Safe rollout

1. Deploy database-compatible schema changes with no destructive migration.
2. Verify health endpoints and callback routes.
3. Verify callback reachability with an approved sandbox-only test bridge.
4. Run local JWT/Firebase/MongoDB regression suite.
5. Complete the external functional matrix.
6. Obtain explicit go-live approval.
7. Deploy only after final approval and review.

## Rollback

- Keep the previous application artifact and environment configuration.
- Disable ABDM outbound routes before reverting database mappings if a callback defect occurs.
- Do not roll back MongoDB data containing audit or consent state without a recovery plan.
- Revoke newly rotated credentials if a deployment is aborted.
- Record sanitized correlation IDs and error codes for incident review.
