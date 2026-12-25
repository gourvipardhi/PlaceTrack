import express from "express";
import jwt from "jsonwebtoken";
import { randomBytes, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { openStore } from "./store.js";

const roles = ["student", "recruiter", "admin"];
const transitions = {
  Applied: ["Shortlisted", "Rejected"],
  Shortlisted: ["Interview", "Rejected"],
  Interview: ["Offered", "Rejected"],
};
const today = () => new Date().toISOString().slice(0, 10);
function requireThat(ok, message = "Invalid input", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function number(value, min, max) {
  requireThat(Number.isFinite(value) && value >= min && value <= max);
  return value;
}
function text(value) {
  requireThat(typeof value === "string" && value.trim() && value.length <= 100);
  return value.trim();
}
function date(value) {
  requireThat(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value &&
      value >= today(),
    "Choose a valid current or future date.",
  );
  return value;
}
function eligibility(j, s) {
  if (!j.open || j.deadline < today()) return "Closed";
  if (j.year !== s.year) return "Different batch";
  return s.cgpa >= j.min ? "Eligible" : "CGPA below minimum";
}
export function createApp(store) {
  const app = express(),
    secret = randomBytes(32);
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    if (req.path.startsWith("/api")) res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "12kb" }));
  // Local role simulation only. No passwords or production identity claims.
  app.post("/api/demo", (req, res) => {
    const role = req.body?.role;
    requireThat(roles.includes(role));
    res.json({
      token: jwt.sign({ role }, secret, {
        expiresIn: "2h",
        algorithm: "HS256",
      }),
    });
  });
  app.use("/api", async (req, res, next) => {
    try {
      req.role = jwt.verify(req.get("authorization")?.split(" ")[1], secret, {
        algorithms: ["HS256"],
      }).role;
    } catch {
      return res
        .status(401)
        .json({ error: "Session expired. Select a demo role again." });
    }
    req.state = await store.read();
    next();
  });
  const permit = (ok) =>
    requireThat(ok, "This action is outside your role.", 403);
  const save = async (req, res) => {
    requireThat(
      await store.save(req.state),
      "Data changed. Refresh and try again.",
      409,
    );
    res.json({ ok: true });
  };
  app.get("/api/dashboard", (req, res) => {
    const { jobs, student, applications } = req.state;
    const visible = jobs.filter(
      (j) => req.role !== "recruiter" || j.owner === req.role,
    );
    const apps = applications.filter((a) =>
      visible.some((j) => j.id === a.job),
    );
    res.json({
      role: req.role,
      student: req.role === "student" ? student : undefined,
      jobs: visible.map((j) => ({
        ...j,
        eligibility: eligibility(j, student),
      })),
      applications: apps.map((a) => ({ ...a, name: student.name })),
    });
  });
  app.put("/api/resume", (req, res) => {
    permit(req.role === "student");
    const link = req.body?.resume;
    requireThat(
      typeof link === "string" &&
        link.length <= 500 &&
        (!link || (URL.canParse(link) && new URL(link).protocol === "https:")),
      "Use a valid HTTPS resume link.",
    );
    req.state.student.resume = link;
    return save(req, res);
  });
  app.post("/api/jobs", (req, res) => {
    permit(req.role !== "student");
    const b = req.body || {};
    requireThat(Number.isInteger(b.year));
    req.state.jobs.unshift({
      id: randomUUID(),
      owner: req.role,
      open: true,
      company: req.role === "recruiter" ? "Orbit Labs" : text(b.company),
      title: text(b.title),
      city: text(b.city),
      skills: text(b.skills),
      min: number(b.min, 0, 10),
      pay: number(b.pay, 0.1, 500),
      year: number(b.year, 2020, 2100),
      deadline: date(b.deadline),
    });
    return save(req, res);
  });
  app.use("/api/jobs/:id", (req, res, next) => {
    req.job = req.state.jobs.find((j) => j.id === req.params.id);
    requireThat(req.job, "Opening not found.", 404);
    permit(req.role !== "recruiter" || req.job.owner === req.role);
    next();
  });
  app.patch("/api/jobs/:id", (req, res) => {
    permit(req.role !== "student");
    requireThat(typeof req.body?.open === "boolean");
    req.job.open = req.body.open;
    return save(req, res);
  });
  app.post("/api/jobs/:id/apply", (req, res) => {
    permit(req.role === "student");
    const { student, applications } = req.state;
    requireThat(
      eligibility(req.job, student) === "Eligible",
      "This opening is closed or you are ineligible.",
      403,
    );
    requireThat(
      !applications.some((a) => a.job === req.job.id),
      "Already applied.",
      409,
    );
    applications.unshift({
      job: req.job.id,
      stage: "Applied",
      resume: student.resume,
      applied: new Date().toISOString(),
      interview: null,
    });
    return save(req, res);
  });
  app.patch("/api/jobs/:id/application", (req, res) => {
    permit(req.role !== "student");
    const a = req.state.applications.find((a) => a.job === req.job.id);
    requireThat(a, "No application found.", 404);
    const { stage, interview } = req.body || {};
    requireThat(transitions[a.stage]?.includes(stage), "Invalid stage change.");
    if (stage === "Interview") {
      requireThat(
        typeof interview === "string" && Date.parse(interview) > Date.now(),
        "Select a future interview time.",
      );
      a.interview = new Date(interview).toISOString();
    }
    a.stage = stage;
    return save(req, res);
  });
  app.get("/", (req, res) =>
    res.sendFile("index.html", { root: process.cwd() }),
  );
  app.use(express.static("public"));
  app.use((err, req, res, next) =>
    res
      .status(err.status || 500)
      .json({
        error:
          err.status === 413
            ? "Request too large."
            : err.type
              ? "Check the submitted data."
              : err.status
                ? err.message
                : "Unable to process request.",
      }),
  );
  return app;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  createApp(await openStore()).listen(port, "127.0.0.1", () =>
    console.log("PlaceTrack at http://127.0.0.1:" + port),
  );
}
