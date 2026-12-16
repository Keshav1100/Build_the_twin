# MIRAI · Customer & KYC portal

This local simulator uses Node 26, Next.js 16, React 19 and TypeScript. Use only fabricated data. The demo role switcher lets anyone on this machine act as any fixture. Never expose this build to other users or a public network.

## Run

From this folder with Docker Desktop running, run `docker compose up --build`. Visit [the queue](http://localhost:3101). Stop with `docker compose down`. The web container starts independently. For live cases start the separate backend on port 8101. Without it the queue displays an error and offers refresh. The optional .env.example sets the server-side API_ORIGIN for the Next.js proxy. All browser requests use lib/api.ts.

## Try a case

1. Open [Customer portal](http://localhost:3101/customer). **Continue to KYC** simulates Group 2 sending an application. Choose a document type and submit a synthetic reference. No real file is needed. Copy the case ID.
2. In [Case queue](http://localhost:3101/staff) search for the ID as KYC Maker. Open it and request information or select **Submit to checker**. For a routine test choose Clear on each simulated check, Low risk and a reason. Any flag or High routes to enhanced review.
3. Close the panel and change Demo role to KYC Checker. Review the same ID. Approve, return, reject or escalate with a reason. Escalated cases can be returned or rejected. The approved EDD clearance process is still open.
4. Verify the timeline in [Audit history](http://localhost:3101/audit) and the outcome in the customer portal. Branch Manager shows Mumbai workload without evidence. [Identity review](http://localhost:3101/identity-resolution) opens a checker simulation. APP-2474 starts with a possible name match. Resolve only with a stated reason.

The role selector and navigation links switch simulated actors. The header, colours and icon are local placeholders pending the platform layout. No sign-in, demographic form, account opening, audit exports or privileged branch routing are provided. Customer Master editing is API-only. The origin polls the API for status. The customer page does not redirect to a real banking application.

## Verify

With web running, use the following commands. Browser tests need the backend and add synthetic cases to the local demo database. Run after the development server has settled.

```sh
docker compose exec web npm run check
docker compose exec web npm run test:unit
docker compose --profile test run --rm e2e
docker compose run --rm --no-deps web npm run build
```

Rebuild the e2e image after changing tests with `docker compose --profile test build e2e`. Keep package-lock.json under version control. GitLab URL and instructor CI are pending. Pull the assigned dev branch and reconcile histories before any push.
