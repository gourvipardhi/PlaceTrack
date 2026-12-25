# PlaceTrack

**[Try the interactive demo](https://gourvipardhi.github.io/PlaceTrack/) · [Mobile preview](mobile.png) · [Technical Q&A](INTERVIEW.md)**

Follow a campus job application from eligibility check to offer. Apply for an Orbit Labs opening as a student, switch to a recruiter to schedule the interview, then review the outcome as an administrator.

| Version | How to try it | Where changes go |
| --- | --- | --- |
| Online demo | Open the demo, then use the role menu | In this tab only. Reload or choose Reset to start again. |
| Full-stack project | Run the commands below with Node.js 24 | Express and JWT role checks with a JSON file or optional MongoDB |

Both versions use fictional records. The role selector simulates user accounts. Please use sample data only.

![Student dashboard with eligibility checks, application stages and the next interview](dashboard.png)

## Quick start

Install Node.js 24 LTS with npm. From the folder containing package.json run

```sh
npm ci
npm start
```

Open [localhost:3000](http://127.0.0.1:3000) in your browser. Stop with Ctrl+C. To run the API tests separately, use `npm test`. To see the [mobile preview](mobile.png), open the screenshot or resize the browser.

## Demo walkthrough

1. **Student** — Explore openings. Filter eligible jobs by CGPA, graduation year and deadline. Optionally save a sample HTTPS resume link under My profile. Apply for the Orbit Labs associate role.
2. **Recruiter** — Switch roles with the top-right menu. Review the new application, shortlist it, then review it again to schedule a future interview. Check that the time appears on the student's dashboard. The recruiter can also create or close assigned openings.
3. **Admin** — Review applications across companies. Mark an interviewed candidate as offered or rejected. Post a job with a different graduation year and switch back to see the eligibility message.

In the local server version, use Refresh to fetch updates from another tab. Dates for deadlines use UTC and include the closing day. Interview times display in the browser's local time zone. Resume links are copied to the application at submission time.

## Storage and boundaries

By default, a local JSON file is created in `data/`. To start fresh, stop the server and move that folder elsewhere. For MongoDB, set the environment variable before starting the app. In Windows PowerShell with a local MongoDB instance running, use

```powershell
$env:MONGODB_URI="mongodb://127.0.0.1:27017/placetrack"
npm start
```

On macOS or Linux use `MONGODB_URI=mongodb://127.0.0.1:27017/placetrack npm start`. The MongoDB adapter seeds one document in the placetrack_demo collection. Use a dedicated demo database. Both storage modes use version checks on writes.

**Portfolio demo only.** In the local server version, the role picker issues short-lived JWTs for simulated roles without verifying identity. Anyone using the demo can choose any role. There is one student persona, one recruiter and one administrator. Use fictional information only. Never expose the demo server publicly or put real resumes, credentials or connection strings in the repository. A production deployment would need real identity verification, independent user accounts, isolated records, secure resume storage and administrative provisioning.

## How it works

- App.jsx and style.css implement responsive dashboards. esbuild generates the browser bundle on startup.
- server.js serves REST endpoints and enforces role, eligibility and stage checks. Applications move through Applied → Shortlisted → Interview → Offered, with rejection available before an offer.
- store.js implements file and MongoDB persistence. Seed dates are relative to first launch.
- api.test.js uses Node's built-in test runner and an isolated temporary file store.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | /api/demo | Select a simulated role |
| GET | /api/dashboard | Retrieve role-specific jobs and applications |
| PUT | /api/resume | Update the student's sample resume link |
| POST | /api/jobs | Publish an opening |
| PATCH | /api/jobs/:id | Close or reopen an opening |
| POST | /api/jobs/:id/apply | Check eligibility and submit once |
| PATCH | /api/jobs/:id/application | Review or schedule an interview |

## Rebuild the online demo

Run `npm run demo` to bundle the React UI, demo.js and the shared seed.js data into docs/index.html. GitHub Pages serves the docs folder on main. The public demo runs entirely in browser memory. The API and MongoDB adapter run only in the full-stack version.

## Author

[Gourvi Pardhi](https://www.linkedin.com/in/gourvi-pardhi/)
