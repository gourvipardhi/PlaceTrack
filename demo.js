// GitHub Pages only. Each page load starts a new fictional cohort in memory.
import { seed } from "./seed.js";
const state = seed();
const student = state.student;
const today = () => new Date().toISOString().slice(0, 10);
function eligibility(j) {
  if (!j.open || j.deadline < today()) return "Closed";
  if (j.year !== student.year) return "Different batch";
  return student.cgpa >= j.min ? "Eligible" : "CGPA below minimum";
}
function check(condition, message = "Check the submitted values.") {
  if (!condition) throw new Error(message);
}
export function simulate(path, role, method, body) {
  if (path === "demo") return { token: body.role };
  const visible = state.jobs.filter(j => role !== "recruiter" || j.owner === role);
  const learner = role === "student";
  if (path === "dashboard") {
    return {
      role, student: learner ? {...student} : undefined,
      jobs: visible.map(j => ({...j, eligibility: eligibility(j)})),
      applications: state.applications.filter(a => visible.some(j => j.id === a.job))
        .map(a => ({...a, name: student.name}))
    };
  }
  if (path === "resume") {
    check(learner && (!body.resume || (URL.canParse(body.resume) &&
      new URL(body.resume).protocol === "https:")), "Use an HTTPS sample link.");
    student.resume = body.resume;
    return;
  }
  if (path === "jobs") {
    check(!learner && body.deadline >= today(), "Choose a current or future deadline.");
    const company = role === "recruiter" ? "Orbit Labs" : body.company;
    check([company,body.title,body.city,body.skills].every(s => s.trim() && s.length <= 100));
    state.jobs.unshift({...body, company, open: true, owner: role, id: String(state.jobs.length)});
    return;
  }
  const [,id,action] = path.split("/");
  const job = visible.find(j => j.id === id);
  check(job);
  const a = state.applications.find(item => item.job === id);
  if (action === "apply") {
    check(learner && !a && eligibility(job) === "Eligible", "Application unavailable.");
    state.applications.unshift({job:id, stage:"Applied", resume:student.resume,
      applied:new Date().toISOString(), interview:null});
    return;
  }
  check(!learner && method === "PATCH");
  if (!action) { job.open = body.open; return; }
  const next = { Applied:"Shortlisted", Shortlisted:"Interview", Interview:"Offered" };
  check(a && next[a.stage] && (body.stage === next[a.stage] || body.stage === "Rejected"));
  if (body.stage === "Interview") {
    check(Date.parse(body.interview) > Date.now(), "Select a future interview time.");
    a.interview = body.interview;
  }
  a.stage = body.stage;
}
