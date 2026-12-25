import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "./store.js";
import { createApp } from "./server.js";
const dir = await mkdtemp(join(tmpdir(), "placetrack-"));
const store = await openStore("", dir);
const server = createApp(store).listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const tokens = {};
async function call(role, path, method = "GET", body, status = 200) {
  const res = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/" + path,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + tokens[role],
      },
      body: JSON.stringify(body),
    },
  );
  const result = await res.json();
  assert.equal(res.status, status, JSON.stringify(result));
  return result;
}
before(async () => {
  for (const role of ["student", "recruiter", "admin"])
    tokens[role] = (await call(null, "demo", "POST", { role })).token;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});
test("role selection and session validation", async () => {
  await call(null, "dashboard", "GET", undefined, 401);
  await call(null, "demo", "POST", { role: "other" }, 400);
});
test("student cannot create jobs and cannot apply below cutoff", async () => {
  await call("student", "jobs", "POST", {}, 403);
  await call("student", "jobs/2/apply", "POST", {}, 403);
});
test("recruiter sees assigned jobs only", async () => {
  const d = await call("recruiter", "dashboard");
  assert.equal(d.jobs.length, 2);
  assert.equal(d.student, undefined);
  await call("recruiter", "jobs/3", "PATCH", { open: false }, 403);
});
test("closed openings block applications", async () => {
  await call("admin", "jobs/1", "PATCH", { open: false });
  await call("student", "jobs/1/apply", "POST", {}, 403);
});
test("resume snapshot, duplicate protection, stage rules and interview", async () => {
  await call("student", "resume", "PUT", { resume: "http://example.com" }, 400);
  await call("student", "resume", "PUT", {
    resume: "https://example.org/sample.pdf",
  });
  await call("student", "jobs/0/apply", "POST", {});
  await call("student", "jobs/0/apply", "POST", {}, 409);
  await call("student", "resume", "PUT", { resume: "" });
  const path = "jobs/0/application";
  await call("student", path, "PATCH", { stage: "Shortlisted" }, 403);
  await call("recruiter", path, "PATCH", { stage: "Offered" }, 400);
  await call("recruiter", path, "PATCH", { stage: "Shortlisted" });
  await call(
    "recruiter",
    path,
    "PATCH",
    { stage: "Interview", interview: "2020-01-01" },
    400,
  );
  await call("recruiter", path, "PATCH", {
    stage: "Interview",
    interview: new Date(Date.now() + 86400000).toISOString(),
  });
  await call("admin", path, "PATCH", { stage: "Offered" });
  const [a] = (await call("student", "dashboard")).applications;
  assert.equal(a.resume, "https://example.org/sample.pdf");
  assert.equal(a.stage, "Offered");
});
test("posting validates the deadline and checks batch", async () => {
  const job = {
    title: "Engineer",
    city: "Remote",
    min: 7,
    year: 2028,
    skills: "Java",
    pay: 6,
    deadline: "2020-01-01",
  };
  await call("recruiter", "jobs", "POST", job, 400);
  job.deadline = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await call("recruiter", "jobs", "POST", job);
  const [j] = (await call("student", "dashboard")).jobs;
  assert.equal(j.eligibility, "Different batch");
  await call("student", "jobs/" + j.id + "/apply", "POST", {}, 403);
});
test("stale writes are not persisted", async () => {
  const a = await store.read(),
    b = await store.read();
  assert.equal(await store.save(a), true);
  assert.equal(await store.save(b), false);
});
