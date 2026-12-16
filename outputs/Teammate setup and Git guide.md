# Build The Twin · Group 1 setup

Use the repository at `github.com/Keshav1100/Build_the_twin`. It is currently public, so teammates can clone it using HTTPS. Push access requires a collaborator invitation. The project contains a Next.js frontend and a FastAPI/PostgreSQL backend. Use Docker Desktop to run both.

## Get the code

For a first checkout, use the HTTPS URL:

```sh
git clone https://github.com/Keshav1100/Build_the_twin.git
cd Build_the_twin
git fetch origin
git switch main
git pull --ff-only
```

If your GitHub account has an SSH key, you can clone `git@github.com:keshav1100/build-the-twin-group-1.git` instead. If the repository already exists on your computer, open its folder and start at `git fetch origin`.

## Run the complete project

Use `main` for the current demo. Start Docker Desktop. From the repository root:

```sh
# First time only. Keep any existing backend/.env and its database password.
test -f backend/.env || cp backend/.env.example backend/.env

docker compose --project-directory backend up -d --build
docker compose --project-directory frontend up -d --build
```

For a fresh installation, set a local-only `POSTGRES_PASSWORD` in `backend/.env` before the first startup. Keep `DEMO_MODE=true` for the local persona workflows. The frontend's default Docker API origin is already set.

| Open | URL |
|---|---|
| Customer portal | http://localhost:3101/customer |
| Staff queue | http://localhost:3101/staff |
| Identity review | http://localhost:3101/identity-resolution |
| Audit history | http://localhost:3101/audit |
| Interactive API | http://localhost:8101/docs |
| Backend health | http://localhost:8101/customers/v1/health |

PostgreSQL creates its database files when its Docker volume is new. Later starts reuse the existing database and apply any pending migrations. Stop the project with the commands below to keep that volume:

```sh
docker compose --project-directory frontend down
docker compose --project-directory backend down
```

If a project fails to start, inspect `docker compose --project-directory backend logs api db` or `docker compose --project-directory frontend logs web`. Check Docker Desktop, ports 8101 and 3101, and the password in `backend/.env`. A password change in `.env` does not change the password already set in an existing database.

## Choose a clean start or optional testing fixtures

With a new volume and an empty `backend/demo-fixtures/` directory, no demo applications are inserted. Open the customer portal, submit a fictional application and its sample KYC document references, and use the staff persona switcher to review it. Use sample Aadhaar and PAN values `000000000000` and `ZZZPZ0000Z`. The switcher uses in-memory demo identities. The project does not create login accounts in PostgreSQL.

To add synthetic customer records and prepared KYC cases:

```sh
cp backend/scripts/testing_users.py backend/demo-fixtures/testing_users.py
docker compose --project-directory backend restart api
```

The API runs the mounted file only if it exists and `DEMO_MODE=true`. The supplied script skips existing fixture references. You can also put your team's trusted copy at the same path. To disable future seeding, move that copy out of `backend/demo-fixtures/` and restart. Existing data stays in place.

To try a genuinely empty database while preserving an existing one, stop the default backend and start a separate Compose project with a distinct volume. The fixture directory must be empty for the clean run:

```sh
docker compose --project-directory backend down
docker compose --project-directory backend -p mirai-g1-clean up -d --build
```

When finished, stop that project with `docker compose --project-directory backend -p mirai-g1-clean down` and start the default backend again. The two projects keep separate volumes. They share host port 8101, so run only one backend at a time.

## Open your assigned checkpoint

Run `git fetch origin`, then `git switch --track origin/day-2` the first time you want Day 2. Replace `day-2` with your assigned checkpoint. On later visits, use `git switch day-2` and `git pull --ff-only`. Use a separate checkout to run an earlier database schema alongside the current demo.

| Branch | Focus |
|---|---|
| `day-1` | Original customer and staff portal baseline, matching service, and initial database migration |
| `day-2` | Group 1 account opening, customer forms, addresses, and KYC handoff |
| `day-3` | Maker/checker review, staff workspace, audit and identity screens |
| `day-4` | KYC status, API and schema references, and persona error cases |
| `day-5` | Final integrated demo, project documentation and five-day plan |

The branches are cumulative review checkpoints and were assembled from the project source. Use `main` to return to the complete project and this setup guide. When you explain a checkpoint, show one customer action, the API or database record it affects, and the result on the appropriate persona screen.
