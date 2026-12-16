# MIRAI · Group 1 customer identity and KYC

A local synthetic simulation using FastAPI, Python 3.15, SQLAlchemy, Alembic and PostgreSQL 19. This is a development system. It is unsafe for real data or network deployment. A client can select any simulated actor. DEMO_MODE=false disables demo access and seeding. Protected calls then fail closed until a gateway provider replaces app/services/staff.py. No shared login, user, session or audit tables are created.

## Run and verify

In this folder, on a fresh checkout copy .env.example to .env once and set a local-only database password before first boot. Preserve an existing .env. Keep it out of Git. Docker Desktop is sufficient.

```sh
docker compose up --build
# In another terminal
curl http://localhost:8101/customers/v1/health
docker compose --profile test run --rm tests
docker compose exec api ruff check app scripts tests
docker compose exec api alembic check
docker compose exec db psql -U postgres -c "SELECT schemaname, count(*) FROM pg_tables WHERE schemaname IN ('customer_kyc','public') GROUP BY 1"
```

[Interactive API](http://localhost:8101/docs) · [OpenAPI](http://localhost:8101/openapi.json). Expect 19 tables in customer_kyc including alembic_version, none in public. Only port 8101 is published to loopback. Test data uses a separate test-db container. The local database uses a named volume and the default local PostgreSQL administrator for bootstrap. Use restricted database roles before deployment. Stop with `docker compose --profile test down` to retain demo data. Startup applies migrations through revision 0003. Docker initializes PostgreSQL when the named volume is new. On later starts, the API reuses the existing data and applies pending migrations.

### Optional testing fixtures

The normal startup inserts no synthetic cases. To load the optional fixtures, use a trusted copy of the supplied script and restart the API:

```sh
cp scripts/testing_users.py demo-fixtures/testing_users.py
docker compose restart api
```

The API runs the mounted file only when it exists and `DEMO_MODE=true`. The script skips existing fixture application references. Removing the file stops future fixture loading and keeps existing rows. To remove the local override without deleting your copy, move it out of `demo-fixtures/` and restart the API. The demo persona switcher uses in-memory role identities, so you can create your first sample case manually on an empty database. There are no database-backed login accounts to seed.

## Local contract

All routes use the provisional /customers/v1 prefix. See OpenAPI for exact fields and validation. Group 1 owns these services. There are no query parameters. The id path segment refers to a KYC case except for party endpoints. Successful responses use 200. Errors return detail with 401 for missing identity, 403 for denied permissions, 404 for unavailable records, 409 for conflicts and 422 for invalid inputs. Demo requests use X-Demo-Actor. Reads are repeatable. Retry mutations only after checking status. Replaying an unchanged application returns its existing case.

| ID | Method and path | Actor and purpose | Body → response |
|---|---|---|---|
| H1 | GET /health | Local readiness | None → status |
| O1 | POST /account-openings | Customer starts a draft | request_id (UUID) → opening status |
| O2 | POST /account-openings/{id}/details | Customer saves applicant details and both addresses, then starts KYC | OpeningSubmission or BusinessSubmission → opening and case status |
| O3 | GET /account-openings/{id} | Owner checks or resumes the opening | None → opening and case status |
| K1 | POST /kyc-cases | Group 2 origin hands off to identity matching | Handoff → case reference and status |
| K2 | GET /kyc-cases | Customer, assigned maker, branch checker, manager or auditor queue | None → scoped case list |
| K3 | GET /kyc-cases/{id} | Same roles or Group 2 origin checking status | None → role-filtered case |
| K4 | POST /kyc-cases/{id}/documents | Owning customer supplies simulated evidence | Evidence → updated case |
| K5 | POST /kyc-cases/{id}/reviews | Maker findings or independent checker decision | Action → updated case |
| I1 | POST /identity-match-cases/{id}/resolve | Checker links a candidate or creates a distinct party using **case ID** | Resolution → updated case |
| P1 | GET /parties/{id} | Scoped maker, checker or auditor reads master | None → masked party |
| P2 | PATCH /parties/{id} | Scoped checker updates profile or appends attributes | Profile → masked party |
| P3 | POST /parties/{id}/relationships | Checker links scoped individual and organisation | Relation → masked party |

Try a handoff and use its returned id in the status URL.

```sh
curl -H 'X-Demo-Actor: origin' -H 'Content-Type: application/json' \
  -d '{"application_id":"APP-EXAMPLE","user_id":"customer-01","name":"Example Retail","kind":"Individual","identifier":"SIM-EXAMPLE"}' \
  http://localhost:8101/customers/v1/kyc-cases
curl -H 'X-Demo-Actor: origin' http://localhost:8101/customers/v1/kyc-cases/REPLACE_WITH_CASE_ID
```

## Decisions and limits

Group 1 collects personal, contact and residential details for the local retail account opening flow. It owns the onboarding draft, identity match and KYC case. Checker approval records a simulated account reference. The origin handoff remains available for external applications. USER_ID, APPLICATION_ID, PARTY_ID and case ID remain distinct. The shared gateway, actor mapping, header, session, audit sink, correlation and external simulators are pending. Structured demo logs stand in for event delivery. Case reviews and decisions persist separately. Group 5 and other consumers need approved contracts before access. Staff actions are branch or assignment scoped. Only Mumbai has interactive staff fixtures. The demo origin represents a single trusted integration.

For new retail or commercial subjects without candidates, create a provisional unverified party. A synthetic identifier and name match, a matching name, a first-name match or multiple candidates trigger manual review. Conflicting IDs block linking. Matching does not grant KYC clearance. No existing parties are merged. A checker may link the application to an existing party. Flags and high risk require enhanced review. The Group 1 opening form submits two synthetic document references. The existing origin handoff can use a single document. Screening and liveness are entered findings, with no external calls. Do not use these rules as bank policy.

Confirm the final schema, routes, shared login and consent ownership, branch permissions, evidence store, retention, matching thresholds, EDD clearance, merge approvals and resubmission rules with the mentor.

## Data dictionary

All rows are Group 1 restricted synthetic data in customer_kyc. Use no cross-schema writes. Every table has a text primary key id and required timezone-aware created_at and updated_at timestamps. Below, ? means nullable, FK targets use id, U means unique and I means indexed. Keep historical rows, restrict referenced deletes and avoid physical deletion pending approved retention. The identifier token is a fictional SIM reference. It is unrelated to login tokens. The stage enum stores evidence, identity, maker, info, checker, escalated, approved or rejected.

### party

Customer identity

- name VARCHAR  I
- kind VARCHAR
- source VARCHAR
- canonical_id VARCHAR ? FK party I
- Check kind IN ('Individual','Organisation')

### identity_match_case

Application match

- application_id VARCHAR   U
- outcome VARCHAR
- resolved_id VARCHAR ? FK party I
- token VARCHAR
- Unique on application_id

### individual_profile

Individual details

- party_id VARCHAR  FK party I U
- occupation VARCHAR ?

### organisation_profile

Organisation details

- party_id VARCHAR  FK party I U
- entity_type VARCHAR ?

### party_address

Address versions

- party_id VARCHAR  FK party I
- value VARCHAR
- source VARCHAR
- verified BOOLEAN

### party_contact

Contact versions

- party_id VARCHAR  FK party I
- value VARCHAR
- source VARCHAR
- verified BOOLEAN

### party_identifier

Synthetic match identifier

- party_id VARCHAR  FK party I
- value VARCHAR
- source VARCHAR
- verified BOOLEAN
- Unique on value

### party_relationship

Organisation roles

- person_id VARCHAR  FK party I
- organisation_id VARCHAR  FK party I
- role VARCHAR
- Check person_id <> organisation_id
- Unique on person_id, organisation_id, role

### identity_match_candidate

Candidate and reason

- match_id VARCHAR  FK identity_match_case I
- party_id VARCHAR  FK party I
- reason VARCHAR
- Unique on match_id, party_id

### kyc_case

Case state and assignment

- application_id VARCHAR   U
- user_id VARCHAR  I
- party_id VARCHAR ? FK party I
- match_id VARCHAR  FK identity_match_case I U
- name VARCHAR
- kind VARCHAR
- branch VARCHAR  I
- maker VARCHAR
- stage stage  I
- request VARCHAR ?
- Unique on application_id

### party_link_merge_history

Party link evidence

- match_id VARCHAR  FK identity_match_case I
- party_id VARCHAR  FK party I
- previous_id VARCHAR ? FK party I
- actor VARCHAR
- reason VARCHAR

### kyc_decision

Final decision

- maker VARCHAR
- outcome VARCHAR
- reason VARCHAR
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR
- Check actor <> maker
- Check outcome IN ('Approved','Rejected')

### kyc_document

Evidence metadata

- label VARCHAR
- reference VARCHAR
- status VARCHAR
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR

### kyc_review_task

Case action history

- action VARCHAR
- reason VARCHAR
- stage stage
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR

### risk_assessment

Due diligence

- level VARCHAR
- diligence VARCHAR
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR

### screening_result

Screening findings

- aml VARCHAR
- pep VARCHAR
- sanctions VARCHAR
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR

### verification_check

Verification findings

- identity VARCHAR
- liveness VARCHAR
- authenticity VARCHAR
- case_id VARCHAR  FK kyc_case I
- actor VARCHAR

### account_opening

Group 1 retail opening. The draft uses a client-generated UUID stored as VARCHAR.
The submitted details and the unique KYC case link are written together.
The application snapshot stays separate from party master data.

- user_id VARCHAR, indexed owner identifier
- case_id VARCHAR, nullable unique FK to kyc_case.id
- details JSONB, nullable until submission. Holds full name, DOB, gender, occupation,
  email, mobile, applicant and account type and branch. After Aadhaar and PAN pass
  format checks, the snapshot stores only `aadhaar_last4` and `pan_last4`.
  Group 1 generates its internal SIM reference from the opening UUID.
  Existing snapshots may contain an older customer-entered simulated identifier.
  `address` is the residential address for individuals or registered address for businesses.
  `communication_address` has the same fields (street, optional second line, city,
  state and PIN). `communication_same_as_primary` records whether the applicant
  reused the primary address. The API resolves and stores both addresses on new
  submissions. Revision 0003 checks these keys when present and preserves older
  snapshots that predate them.
- account_reference VARCHAR, nullable and unique. Set on checker approval in the demo.
