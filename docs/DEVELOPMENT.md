# Development and operations

## Requirements

- Node.js 22 or newer and npm.
- Docker Desktop with the Linux container engine for PostgreSQL and the local code runner.
- Windows PowerShell, WSL, or Linux. Keep the project and `node_modules` in the same operating system environment; do not share Windows and WSL dependencies.

## Local setup

Run commands from the repository root. In PowerShell:

```powershell
Copy-Item .env.example .env
npm install
docker compose up -d postgres
npm run db:migrate
npm run runner:build
npm run dev
```

Edit `.env` before starting the app. Set `SESSION_SECRET` to a random value of at least 32 characters. The example database URL and local PostgreSQL credentials are for development only. Do not commit `.env` or use those credentials in a public deployment.

The root `npm run dev` script starts the API and web app, detects a usable LAN IPv4 address, and prints the URLs. Open `http://localhost:3000` on the host. Other devices can use the printed LAN URL when they can reach the host. Keep the terminal running. Windows Defender Firewall must allow inbound TCP 3000 and 4000. PostgreSQL binds to localhost and should not be exposed to the LAN. WSL2 NAT may require Windows port forwarding for LAN access.

To stop the services, press Ctrl+C in the development terminal. PostgreSQL can remain running; stop it with `docker compose down` when finished. This preserves the database volume. To delete local database contents, explicitly remove the `algorithm-auction-postgres` volume.

## Accounts

The app does not create default accounts. For the generated event accounts, place the provided `credentials.seed.json` in the repository root and run:

```powershell
npm run accounts:provision
```

The provisioning command creates two administrators and ten two-member teams in one transaction and refuses to overwrite matching account or team codes. Store the generated credentials workbook securely; it contains passwords. For a single administrator, use `npm run admin:create -w @algorithm-auction/api` and follow the prompts.

## Local code execution

The example `.env` selects `EXECUTION_BACKEND=docker`. Build the runner image with `npm run runner:build`. Docker must remain available to the API process. The runner uses an ephemeral container with no network, a read-only base filesystem, and CPU, memory, process, and output limits. It supports Python, Java, C, and C++.

After the API is running, verify the runner integration from a second terminal:

```powershell
npm run runner:smoke -w @algorithm-auction/api
```

The smoke command compiles/runs one input-output case in each supported language. If Docker is unavailable, set `EXECUTION_BACKEND=disabled` to run the web/API without code execution, or configure a separately secured Judge0-compatible service using `EXECUTION_BACKEND=judge0`, `JUDGE0_URL`, and (if required) `JUDGE0_AUTH_TOKEN`. Do not enable execution for a real event until the sandbox limits and service connectivity have been checked.

## Database changes

For a new local database, `npm run db:migrate` applies checked-in migrations and generates the Prisma client. For an already provisioned deployment, apply reviewed migrations with:

```powershell
npm run db:deploy -w @algorithm-auction/api
```

Do not use `prisma migrate dev` against production. Back up production data before applying schema changes.

## Local network access

The development launcher detects the host's active private IPv4 address and sets the web/API origins for that run. On Windows and WSL it queries the Windows physical network adapters; on Linux it filters virtual interfaces. A network address change causes the API and web processes to restart. All devices must be on a network that permits client-to-host traffic; guest Wi-Fi isolation or firewall rules can still block access. Never expose PostgreSQL port 5432 or the development server directly to the public internet.

## Useful checks

```powershell
npm run build
npm test
npm run runner:smoke -w @algorithm-auction/api
```

The build compiles the shared package, API, and web app. Unit tests cover domain calculations and output comparison. The runner smoke check needs Docker and the runner image. Database-backed and browser end-to-end verification also need a running PostgreSQL database and configured execution service; a successful build or unit test alone does not verify those integrations.

## Implemented features and operational limits

The application includes admin and team workflows, auctions, allocation, server-timed coding sessions, collaborative editing, submissions, scoring, and the leaderboard. Real-time messages are invalidation updates; persisted API/database state remains authoritative. The local runner and the Judge0 adapter are supported execution paths.

Before using the app for an event, verify database migrations and backups, admin account access, event configuration, two-member collaboration/reconnect, auction contention, timer expiry/extension, hidden-case isolation, score recalculation, and sandbox limits in the target environment. Production deployment additionally requires HTTPS, strong secrets, protected database access, monitoring, and tested restore procedures.
