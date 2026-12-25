# PlaceTrack interview guide

## A 30-second introduction

PlaceTrack is a campus recruitment demo. A student can check eligibility and apply for a job. A recruiter can shortlist the student and schedule an interview. An administrator can review applications across companies. The React interface shows each role a different dashboard. The full-stack version uses an Express API and validates each change on the server. The public demo lets visitors try all three roles with sample data in their own tab.

## Show it in 90 seconds

1. Start as Student. Open **Openings** and explain why the sample 8.1 CGPA misses Forma’s 8.5 cutoff. Apply for Associate Software Engineer at Orbit Labs.
2. Switch to **Recruiter**. Click **Review**, then **Shortlist**. Reopen Review and choose a future interview time.
3. Switch to **Admin**. Open **Applications**, find the same role and mark it offered. Return to Student to show the status.
4. In the online demo, use **Reset** to start over. For the Express version, show the seven tests with `npm test`.

## Interview questions and sample answers

**1. What problem does the project solve?**  
A student may have to check several notices to find deadlines, eligibility rules and interview times. PlaceTrack puts these details and the current application status in one place.

**2. What does React do?**  
It displays the dashboard and updates the visible jobs and applications when the user changes roles, searches or takes an action. The counts come from the same records as the lists.

**3. What is the difference between Node.js and Express?**  
Node.js runs JavaScript on the server. Express provides routing and middleware to handle HTTP requests, validate sessions and return JSON.

**4. How does the eligibility check work?**  
The opening must be active, its deadline must not have passed, the student's graduation year must match and their CGPA must meet or exceed the cutoff. The Express API checks again when the application is submitted.

**5. How do you prevent duplicate applications?**  
There is one sample student. The server checks for an existing application with the same job ID and returns HTTP 409 on a duplicate. For many students, I would enforce a unique database index on student ID and job ID together.

**6. What is a JWT in this project?**  
It is a signed token carrying a demo role. The API verifies the signature and expiration before using that role. Tokens expire after two hours. The role picker simulates sign-in, so anyone can select a role. It does not verify a real person's identity.

**7. How does authorization work?**  
Students can apply and change their sample resume link. Recruiters can manage their assigned jobs. Admins can manage jobs across companies. The Express server checks access before modifying data, even if a UI button is hidden.

**8. What happens when a student applies?**  
React sends a POST request to `/api/jobs/:id/apply`. The API checks permissions, eligibility and duplicates. It saves an Applied record with a timestamp and a copy of the current resume link. React then reloads the dashboard.

**9. Why copy the resume link?**  
Changing the profile link later should not change what was submitted earlier. This only preserves the URL. The file at that address could still change.

**10. How do you handle invalid stage changes?**  
The normal path is Applied → Shortlisted → Interview → Offered. Rejection is allowed before an offer. An attempt to jump directly from Applied to Offered returns HTTP 400. Interview times must be in the future.

**11. How is data stored?**  
The local server uses a JSON file by default. If MONGODB_URI is supplied, it uses one MongoDB document for the sample cohort. The public GitHub Pages demo instead keeps temporary records in browser memory.

**12. What if two requests update the same data at once?**  
Each write checks the version it originally read. If another request already committed a change, the old version is rejected. The local file adapter serializes writes in one process. MongoDB uses a conditional replacement. The user can refresh and retry.

**13. What did you test?**  
Seven API tests cover session validation, role restrictions, eligibility, closed jobs, resume links, duplicate submissions, stage changes, job posting and stale writes. The browser walkthrough covers applying, shortlisting, scheduling and making an offer. The API tests use a temporary file store. MongoDB integration needs separate testing.

**14. Why is the public demo different from the backend?**  
GitHub Pages serves static files. The demo uses the same interface and sample records, with a browser adapter that simulates requests. This keeps visitors' changes separate. To demonstrate JWT validation and persistence, run the Node.js version locally.

**15. What would you improve before real campus use?**  
Replace the role selector with verified accounts, assign roles administratively, separate records by student and employer, use private resume storage, add audit history and test with multiple users. The current project is a portfolio demonstration.

## Before an interview

Run the walkthrough yourself and read the apply route in server.js. Explain which parts you implemented, tested or reviewed and where you used AI assistance. Avoid claiming a live MongoDB deployment, real student users or production authentication.
