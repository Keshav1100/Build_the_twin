# MIRAI · Customer & KYC portal

This local simulator uses Node 26, Next.js 16, React 19 and TypeScript. Use only fabricated data. The demo role switcher lets anyone on this machine act as any fixture. Never expose this build to other users or a public network.

## Run

From this folder with Docker Desktop running, run `docker compose up --build`. Visit [the queue](http://localhost:3101). Stop with `docker compose down`. The web container starts independently. For live cases start the separate backend on port 8101. Without it the queue displays an error and offers refresh. The optional .env.example sets the server-side API_ORIGIN for the Next.js proxy. All browser requests use lib/api.ts.

## Customer handoff

Group 8 owns the shared header and footer. Group 1 renders only the verification content between them. The reusable component is `components/customer/Verification.tsx`. Mount it with a single caseId and key it by that ID when switching subjects. Staff navigation and the case table are confined to the staff workspace.

The proposed Group 2 integration creates or resumes a case through the origin service, then opens `/kyc?case_id=KYC-XXXXXXXX` using the returned ID. The customer view requests only that case. The backend checks customer ownership. The ID is a reference, never an access credential. An invalid or missing link cannot select another case. Group 2 can poll the case status. Live gateway authentication, return navigation and the platform shell still need the other groups' contracts.

Open [the customer portal](http://localhost:3101/customer) and select **Start new application**. Choose Individual or Business and the account type. The Details step collects the residential or registered address plus a communication address. Keep **Use the same address** selected to reuse the primary address, or uncheck it to enter a separate address. Review both addresses and submit the application after choosing both KYC documents. **Resume or check status** reopens the latest application on this browser. The status screen shows the KYC stage and the simulated account outcome.

## Try a case

1. Open the separate [handoff simulator](http://localhost:3101/demo-handoff) and press **Continue to KYC**. Save the resulting URL, choose a sample document and submit for review. Use the displayed synthetic name to find the case in staff tools.
2. In [Case queue](http://localhost:3101/staff) search for the ID as KYC Maker. Open it and request information or select **Submit to checker**. For a routine test choose Clear on each simulated check, Low risk and a reason. Any flag or High routes to enhanced review.
3. Close the panel and change Demo role to KYC Checker. Review the same ID. Approve, return, reject or escalate with a reason. Escalated cases can be returned or rejected. The approved EDD clearance process is still open.
4. Verify the timeline in [Audit history](http://localhost:3101/audit) and the outcome by reopening the saved URL. Branch Manager shows Mumbai workload without evidence. [Identity review](http://localhost:3101/identity-resolution) opens a checker simulation. When optional fixtures are loaded, APP-2474 starts with a possible name match. Resolve only with a stated reason.

The role selector and navigation links switch simulated actors. The staff header is a local demo placeholder. Sign-in, audit exports and privileged branch routing are pending. Retail intake uses the Mumbai demo staff and fictional customer details. Customer Master editing is API-only. The origin polls the API for status. The customer page does not redirect to a real banking application.

## Verify

With web running, use the following commands. Browser tests need the backend and add synthetic cases to the local demo database. Run after the development server has settled.

```sh
docker compose exec web npm run check
docker compose exec web npm run test:unit
docker compose --profile test run --rm e2e
docker compose run --rm --no-deps web npm run build
```

Rebuild the e2e image after changing dependencies with `docker compose --profile test build e2e`. Keep package-lock.json under version control. See the root setup guide for the repository and the optional fixtures.
