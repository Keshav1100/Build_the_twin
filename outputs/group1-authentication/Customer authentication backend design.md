# Customer authentication backend design

Status: proposed design for Group 1 and Group 8 review. This is a contract and storage design. The current running application still uses the X-Demo-Actor fixture and has no implemented authentication API.

## Ownership and trust

Group 1 owns customer login records in PostgreSQL, credential verification, OTP delivery/verification, reset links, consent evidence and authentication audit. Group 8 owns the shared screens, its session, roles and menus. The user assigned login/sign-up design to Group 1. Screen ownership can therefore be coordinated with Group 8 without changing these service contracts. Employee credentials, shared schema ownership and employee types remain undecided.

The browser calls the Platform backend. Platform calls Group 1 over mutually authenticated TLS using an allowlisted service identity. Resolve roles on the Platform. Login details never grant a role. Every Group 1 response is Cache-Control: no-store. Passwords, OTPs, reset links and captcha secrets are excluded from logs.

Captcha is verified on the Platform server against its provider. It sends a signed short-lived proof bound to client_id, request digest, action, nonce and expiry. Group 1 verifies it and consumes the nonce once. A client-supplied boolean or a browser-only captcha check is insufficient. Retry the same Idempotency-Key to retrieve the original result rather than spending a second captcha proof.

The existing onboarding and KYC endpoints require a separate gateway integration before a real login works end to end. The gateway must validate the Platform session and supply the authenticated user_id and authorized role. It must ignore and remove browser-supplied X-Demo-Actor. Customer ownership then uses that user_id. This bridge is an integration dependency, not part of the present demo identity mechanism.

## Customer lifecycle

1. Sign-up reserves unique normalized mobile and email on PENDING_MOBILE and records accepted Terms/Privacy versions, source client and server received time.
2. Sign-up OTP verification activates the login and allocates a customer ID. It returns non-secret login details to Group 8, which may start a session.
3. Sign-up sets no password. Mobile OTP is immediately available after activation. The reset-link flow sets the first password as well as replacing one.
4. Account opening uses the existing /customer frontend entry and /customers/v1/account-openings API. Production URL must be configured by Group 8. New login starts with party_id=null and kyc_verified=false.
5. Link to the confirmed party after scoped onboarding identity resolution. user_id identifies the login and can own several applications. One nullable linked party is the initial supported model. Business representative-to-many-business access needs a later association model.
6. Disabled accounts cannot authenticate, consume a login code or complete reset. Login-affecting changes increment credential_version and generate revocation events.

Customer IDs use CUS- plus twelve uppercase hexadecimal characters, with database uniqueness and collision retry. IDs are opaque references, not authentication factors. subject_type=CUSTOMER, employee_id=null, employee_type=null. customer_type defaults to INDIVIDUAL for a personal login. BUSINESS applies to a business-scoped login only after the representation model is agreed. Never grant business access from a form selection alone.

party_id and kyc_verified come from the owned party link and latest approved KYC state. A new or unresolved customer returns null/false. Group 8 must refresh authorization context after KYC or link changes; the integration mechanism is pending.

## Proposed rules

These values are proposed Group 1 defaults and require the mentor/Platform's agreement.
- Mobile: canonical +91 plus ten digits, first digit 6-9. Email normalized to the project's agreed case-folded representation, maximum 254 characters.
- OTP: cryptographically random six digits, five-minute expiry, one consumption, five wrong attempts for the whole resend chain.
- Resend: minimum 30 seconds, five sends per destination per hour. Resend replaces the challenge and invalidates the old code without resetting the chain's failed attempts.
- Password: 15-128 characters, allow spaces and Unicode, check known-compromised passwords. Argon2id with stored algorithm/version/parameters, at least 19 MiB memory, two iterations and one lane, then tune on the deployment host.
- Password failures: five in fifteen minutes temporarily throttle for fifteen minutes. Use account, service client and trusted IP limits to cover existing and unknown accounts. Do dummy hash work for unknown IDs. Return the same outward response for wrong, locked and disabled accounts.
- Reset: 256-bit opaque token, fifteen minutes, single use, stored as a digest. Link uses a configured allowlisted HTTPS Platform origin. Request always returns 202, including unknown email.
- Captcha proof: two-minute validity, server-verified signature, action and payload binding, one-use nonce.
- Pending signup: expire unverified reservations after 24 hours in an audited cleanup job. An existing pending customer must restart via a fresh challenge and re-enter the same details; never overwrite pending details just because the phone is unverified.
- Idempotency: caller + route + UUID key, keyed request digest and non-secret response. Retain for 24 hours. Store a tombstone for expired keys to reject stale replay. Recheck expiry, credential_version and enabled status before replaying authentication success.

## Transaction and storage design

Use a proposed customer_auth namespace in the same Group 1 PostgreSQL database. Final namespace name is awaiting integration agreement. Keep customer_kyc schema and its existing migrations intact.

customer_login stores the UUID login ID, unique customer ID, normalized contacts, encrypted contact/name fields, HMAC contact lookup digests, nullable party link, password hash/version, status, verified time and lock counters. Keys for encryption and HMAC live outside the database.

consent_record stores accepted document versions, client-supplied accepted_at and server recorded_at. Do not trust the client time as the only evidence.

auth_challenge stores a UUID, purpose SIGNUP/LOGIN/RESET, nullable customer ID for decoy requests, chain ID, keyed OTP digest or high-entropy reset digest, expiry, failures, send count, used/replaced times and credential version. Low-entropy OTPs require keyed HMAC with a separate secret, not an unkeyed fast hash. Send raw codes only via the encrypted delivery outbox. Never put codes or token digests into successful replies.

authentication_event stores a reference for a successful sign-in and restricted failure reasons. auth_session_ref is this event UUID. It is a correlation ID and holds no session, access token or refresh token.

integration_request stores idempotency results, keyed request digests and expiry. rate_bucket stores atomic shared counters. captcha_nonce prevents proof replay. integration_outbox queues encrypted OTP/reset delivery and Platform revocation events.

Lock the customer, challenge and chain-root rows during verification/reset. Aggregate failed attempts across the chain while holding that root lock. Successful verification consumes the code and creates one auth event in the same transaction. Failed attempt increments commit before returning an error. Concurrent successful verifications must leave one winner.

Reset and disable commit the credential/status change and a revocation outbox event together. The worker sends event_id as Idempotency-Key, retries failed delivery with backoff, records acknowledgement and alerts on exhausted retries. Never roll back the password because the Platform is temporarily unavailable. Group 8 must agree the maximum revocation delay and fail-closed policy.

A reset link or OTP must not be returned in the public API. Delivery events contain encrypted payloads with key ID, short expiry and restricted worker access. Worker retries the same delivery ID. A superseded challenge is checked before sending. Retain expiry until delivery confirmation, then delete secret material.

## Platform decisions and answers

A-H are covered in the OpenAPI. I completes reset/first-password; J is a restricted operations boundary for disable.
Employee API D returns 501 EMPLOYEE_AUTH_UNDECIDED until its shared record provider is agreed. No employee signup exists.
Every successful customer password, login OTP and signup OTP returns all eleven requested keys; employee fields and unresolved party_id are nullable. customer_id is an extra useful field.
auth_session_ref is an authentication event reference for both password and OTP; it is never the secret OTP/token digest. The code 482719 in examples is synthetic and must never be a fixed accepted code in a real environment.
Sign-out needs no Group 1 call because Group 8 owns sessions.
The proposed 15-minute idle and 60-minute absolute Platform session lifetimes remain Group 8's pending decision.
PASSWORD_CHANGED, USER_DISABLED and SECURITY_EVENT are sufficient for the first revocation contract.
Unknown/locked/disabled password checks share AUTHENTICATION_FAILED outwardly. Internal audit can distinguish ACCOUNT_LOCKED and USER_DISABLED. Existing signup contacts produce generic accepted replies; no public MOBILE_EXISTS or EMAIL_EXISTS response.

## Implementation steps and acceptance

1. Agree namespace, service trust, captcha proof signing, delivery provider and reset-link origin.
2. Implement customer storage, encryption/key management, Argon2id, audit and unique contact reservation.
3. Implement A/B/C/E/F/G/H/I, concurrency control, shared throttling and delivery workers.
4. Implement revocation worker and operations disable after agreeing the admin service identity.
5. Connect Platform login session creation and gateway identity to onboarding ownership.
6. Test duplicate signup races, OTP replay, resend rotation, locked/disabled cases, reset reuse, concurrent verification, rollback-safe counters, delivery outages, generic response parity, idempotent retry and secret-free logging. Test employee boundary returns 501 until configured.

Reference sources:
- Group 8, Platform_Login_Flow_for_Group1.md, supplied 16 December 2026.
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP Forgot Password Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html

Employee shared schema, business representative associations, delivery SLAs and lifecycle retention windows remain decisions for the teams. The existing KYC API reference stays separate from this proposed authentication API.
