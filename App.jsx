import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  LayoutDashboard,
  BriefcaseBusiness,
  Files,
  CalendarDays,
  UserRound,
  Search,
  MapPin,
  ArrowUpRight,
  ArrowRight,
  Check,
  Plus,
  RefreshCw,
  Clock3,
  GraduationCap,
  UsersRound,
  ShieldCheck,
  ChevronRight,
  NotebookTabs,
} from "lucide-react";
import "./style.css";
const online = typeof PUBLIC_DEMO !== "undefined" && PUBLIC_DEMO;

const nice = (d, time = false) =>
  new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    ...(time ? { hour: "numeric", minute: "2-digit" } : { timeZone: "UTC" }),
  }).format(new Date(d));
async function request(path, token, method = "GET", body) {
  if (online) return (await import("./demo.js")).simulate(path,token,method,body);
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result;
}
const roles = { student: "Student", recruiter: "Recruiter", admin: "Admin" };
function App() {
  const [data, setData] = useState(null),
    [token, setToken] = useState(""),
    [page, setPage] = useState("Overview");
  const [message, msg] = useState(""),
    [busy, setBusy] = useState(false),
    [query, search] = useState(""),
    [filter, choose] = useState("All");
  const [modal, show] = useState(null);
  function navigate(p) {
    setPage(p);
    choose("All");
    search("");
    msg("");
    show(null);
  }
  async function change(role) {
    setBusy(true);
    try {
      const { token: t } = await request("demo", "", "POST", { role });
      const fresh = await request("dashboard", t);
      setToken(t);
      setData(fresh);
      navigate("Overview");
    } catch (e) {
      msg(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    change("student");
  }, []);
  async function update(path, method, body, success) {
    if (busy) return;
    setBusy(true);
    msg("");
    try {
      if (path) await request(path, token, method, body);
      setData(await request("dashboard", token));
      show(null);
      msg(success || "Dashboard refreshed.");
    } catch (e) {
      msg(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <main>
        {message || "Loading PlaceTrack…"}
        {message && <button onClick={() => change("student")}>Retry</button>}
      </main>
    );
  const { student, jobs, applications, role } = data;
  const admin = role === "admin",
    overview = page === "Overview",
    tracking = page === "Applications" || page === "Interviews";
  const application = (j) => applications.find((a) => a.job === j.id);
  const active = (j) => j.eligibility !== "Closed";
  const eligible = jobs.filter((j) =>
    student ? j.eligibility === "Eligible" && !application(j) : active(j),
  );
  const interviews = applications
    .filter((a) => a.stage === "Interview")
    .sort((a, b) => Date.parse(a.interview) - Date.parse(b.interview));
  const offers = applications.filter((a) => a.stage === "Offered");
  const metrics = [
    [
      student ? "Eligible jobs" : "Open jobs",
      eligible.length,
      BriefcaseBusiness,
      "Openings",
    ],
    ["Applications", applications.length, Files, "Applications"],
    ["Interviews", interviews.length, CalendarDays, "Interviews"],
    ["Offers", offers.length, Check, "Applications"],
  ];
  const nav = [
    ["Overview", LayoutDashboard],
    ["Openings", BriefcaseBusiness],
    ["Applications", NotebookTabs],
    ["Interviews", CalendarDays],
    ...(student ? [["My profile", UserRound]] : []),
  ];
  const options = tracking
    ? ["All", "Applied", "Shortlisted", "Interview", "Offered", "Rejected"]
    : student
      ? ["All", "Eligible", "Applied", "Closed"]
      : ["All", "Open", "Closed"];
  const rows = jobs.filter((j) => {
    const a = application(j);
    if (overview) return student ? eligible.includes(j) : !!a;
    if (tracking && !a) return false;
    if (page === "Interviews" && a.stage !== "Interview") return false;
    if (
      ![j.title, j.city, j.skills, j.company, a?.name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    )
      return false;
    if (filter === "All") return true;
    if (tracking) return a.stage === filter;
    if (filter === "Applied") return !!a;
    if (filter === "Eligible") return eligible.includes(j);
    return filter === "Open" ? active(j) : !active(j);
  });
  const next = interviews.find((a) => Date.parse(a.interview) > Date.now());
  const upcoming = jobs.find((j) => j.id === next?.job);
  function stage(j, value, interview) {
    update(
      "jobs/" + j.id + "/application",
      "PATCH",
      { stage: value, interview },
      "Application updated.",
    );
  }
  function dialog(value) {
    msg("");
    show(value);
  }
  function actions(j, a) {
    if (student) {
      if (a) return <span className={"pill " + a.stage}>{a.stage}</span>;
      if (j.eligibility !== "Eligible")
        return <span className="pill">{j.eligibility}</span>;
      return (
        <button className="primary" onClick={() => dialog({ apply: j })}>
          Apply <ArrowUpRight />
        </button>
      );
    }
    if (!tracking && !overview)
      return (
        <button
          onClick={() =>
            update(
              "jobs/" + j.id,
              "PATCH",
              { open: !j.open },
              "Opening updated.",
            )
          }
        >
          {j.open ? "Close" : "Reopen"}
        </button>
      );
    return (
      <button onClick={() => dialog({ review: j, a })}>
        Review <ChevronRight />
      </button>
    );
  }
  function card(j) {
    const a = application(j);
    return (
      <article key={j.id}>
        <span className={"logo t" + (j.company.charCodeAt(0) % 5)}>
          {j.company[0]}
        </span>
        <div className="grow">
          <h3>{j.title}</h3>
          <div className="company">
            {j.company} <span>·</span> <MapPin />
            {j.city}
          </div>
          {a && (tracking || (!student && overview)) ? (
            <div className="tags">
              <b>
                {student
                  ? "Applied " + nice(a.applied)
                  : a.name + " · " + a.stage}
              </b>
              {a.stage === "Interview" && <b>{nice(a.interview, true)}</b>}
            </div>
          ) : (
            <div className="tags">
              {j.skills.split(",").map((s, i) => (
                <b key={i}>{s.trim()}</b>
              ))}
            </div>
          )}
        </div>
        <div className="details">
          <strong>₹{j.pay} LPA</strong>
          <small>
            {j.min}+ CGPA · {j.year}
          </small>
          <small>{active(j) ? "By " + nice(j.deadline) : "Closed"}</small>
        </div>
        {actions(j, a)}
      </article>
    );
  }
  const alert = message && (
    <div className="notice" role="status">
      {message}
    </div>
  );
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <i>
            <Layers />
          </i>
          PlaceTrack
        </div>
        <div className="label">WORKSPACE</div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={page === name ? "selected" : ""}
              onClick={() => navigate(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="sideBottom">
          <GraduationCap />
          <strong>Campus demo</strong>
          <p>Sample accounts and fictional openings. Use demo data only.</p>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <small>
              Workspace &nbsp; / &nbsp; <strong>{page}</strong>
            </small>
          </div>
          <div className="tools">
            {online && <button onClick={() => { if (window.confirm("Reset this tab to sample data?")) window.location.reload(); }}>Reset</button>}
            <button
              aria-label="Refresh"
              disabled={busy}
              onClick={() => update()}
            >
              <RefreshCw />
            </button>
            <label>
              Demo role{" "}
              <select
                aria-label="Demo role"
                disabled={busy}
                value={role}
                onChange={(e) => change(e.target.value)}
              >
                {Object.entries(roles).map(([r, n]) => (
                  <option value={r} key={r}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <i>{student ? "AR" : admin ? <ShieldCheck /> : <UsersRound />}</i>
          </div>
        </header>
        {online && <div className="demoNote">Interactive demo · Sample data stays in this tab until reload. <a href="https://github.com/gourvipardhi/PlaceTrack" target="_blank" rel="noopener noreferrer">View source ↗</a></div>}
        <div className="content">
          <section className="title">
            <div>
              <h1>
                {overview
                  ? student
                    ? "Welcome back, Ananya"
                    : admin
                      ? "Campus overview"
                      : "Recruiter overview"
                  : page}
              </h1>
              <p>
                {student
                  ? "Class of " +
                    student.year +
                    "   ·   " +
                    student.cgpa +
                    " CGPA"
                  : admin
                    ? "Manage recruitment across all companies."
                    : "Manage your assigned roles and applicants."}
              </p>
            </div>
            {student ? (
              overview && (
                <button
                  className="primary"
                  onClick={() => navigate("Openings")}
                >
                  Explore openings <ArrowRight />
                </button>
              )
            ) : (
              <button
                className="primary"
                onClick={() => dialog({ post: true })}
              >
                <Plus /> Post opening
              </button>
            )}
          </section>
          {!modal && alert}
          {overview && (
            <section className="metrics">
              {metrics.map(([name, count, Icon, p], i) => (
                <button
                  key={name}
                  onClick={() => {
                    navigate(p);
                    if (i === 3) choose("Offered");
                    if (!i) choose(student ? "Eligible" : "Open");
                  }}
                >
                  <i className={"t" + i}>
                    <Icon />
                  </i>
                  <div>
                    <small>{name}</small>
                    <strong>{count}</strong>
                  </div>
                </button>
              ))}
            </section>
          )}
          {page === "My profile" ? (
            <section className="box profile">
              <h2>{student.name}</h2>
              <p>
                Class of {student.year} · {student.cgpa} CGPA
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  update(
                    "resume",
                    "PUT",
                    { resume: e.target.resume.value.trim() },
                    "Resume link saved.",
                  );
                }}
              >
                <label>
                  Resume link
                  <input
                    type="url"
                    name="resume"
                    defaultValue={student.resume}
                    placeholder="https://example.org/sample.pdf"
                  />
                </label>
                <p>
                  Use a sample HTTPS link. New applications keep a snapshot of
                  this link. Leave blank to clear it.
                </p>
                <button className="primary">Save link</button>
              </form>
            </section>
          ) : (
            <div className={overview ? "columns" : ""}>
              <section className="box">
                <div className="boxTitle">
                  <h2>
                    {overview
                      ? student
                        ? "Eligible openings"
                        : "Applicant queue"
                      : rows.length +
                        " " +
                        (rows.length === 1 ? "result" : "results")}
                  </h2>
                  {overview && (
                    <button
                      className="link"
                      onClick={() =>
                        navigate(student ? "Openings" : "Applications")
                      }
                    >
                      View all <ArrowRight />
                    </button>
                  )}
                </div>
                {!overview && (
                  <div className="filters">
                    <label>
                      <Search />
                      <input
                        placeholder="Search jobs, skills or cities"
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    {page !== "Interviews" && (
                      <select
                        aria-label="Filter"
                        value={filter}
                        onChange={(e) => choose(e.target.value)}
                      >
                        {options.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
                {(overview ? rows.slice(0, 4) : rows).map(card)}
                {!rows.length && (
                  <p className="empty">
                    {overview
                      ? "No new matches right now."
                      : "No matching records."}
                  </p>
                )}
              </section>
              {overview && (
                <section className="rail">
                  <div className="next">
                    <div className="eyebrow">
                      <CalendarDays /> NEXT INTERVIEW
                    </div>
                    <h2>{upcoming?.company || "No upcoming interviews"}</h2>
                    {upcoming && (
                      <>
                        <p>{upcoming.title}</p>
                        <div className="time">
                          <Clock3 />
                          {nice(next.interview, true)}
                        </div>
                      </>
                    )}
                    <button onClick={() => navigate("Interviews")}>
                      View interviews <ArrowRight />
                    </button>
                  </div>
                  <div className="box pipeline">
                    <h2>Application stages</h2>
                    {[
                      "Applied",
                      "Shortlisted",
                      "Interview",
                      "Offered",
                      "Rejected",
                    ].map((s, i) => {
                      const total = applications.filter(
                        (a) => a.stage === s,
                      ).length;
                      return (
                        <div key={s}>
                          <div className="between">
                            {s}
                            <strong>{total}</strong>
                          </div>
                          <div className="bar">
                            <div
                              className={"bar" + i}
                              style={{
                                width:
                                  (100 * total) / (applications.length || 1) +
                                  "%",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
      {modal && (
        <dialog open aria-label="Action">
          <button
            className="close"
            aria-label="Close dialog"
            onClick={() => show(null)}
          >
            ×
          </button>
          {alert}
          {modal.apply && (
            <>
              <h2>Confirm application</h2>
              <h3>{modal.apply.title}</h3>
              <p>
                {modal.apply.company} · {modal.apply.city} · ₹{modal.apply.pay}{" "}
                LPA
              </p>
              <p>
                {student.resume
                  ? "Your saved resume link will be shared."
                  : "No resume linked. You can apply without one or add a sample link in My profile."}
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  update(
                    "jobs/" + modal.apply.id + "/apply",
                    "POST",
                    {},
                    "Application submitted. Check Applications for progress.",
                  )
                }
              >
                Submit application
              </button>
            </>
          )}
          {modal.post && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const b = Object.fromEntries(new FormData(e.target));
                for (let k of ["pay", "min", "year"]) b[k] = Number(b[k]);
                update("jobs", "POST", b, "Job published in Openings.");
              }}
            >
              <h2>Post an opening</h2>
              {admin && (
                <label>
                  Company
                  <input name="company" required />
                </label>
              )}
              {!admin && <p>Orbit Labs</p>}
              <label>
                Job title
                <input name="title" required />
              </label>
              <label>
                Location
                <input name="city" required />
              </label>
              <label>
                Skills, comma separated
                <input name="skills" required />
              </label>
              <div className="pair">
                <label>
                  Pay (LPA)
                  <input
                    type="number"
                    step=".1"
                    min=".1"
                    max="500"
                    name="pay"
                    required
                  />
                </label>
                <label>
                  Minimum CGPA
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step=".01"
                    name="min"
                    required
                  />
                </label>
              </div>
              <div className="pair">
                <label>
                  Batch
                  <input
                    type="number"
                    name="year"
                    defaultValue="2027"
                    required
                  />
                </label>
                <label>
                  Deadline
                  <input type="date" name="deadline" required />
                </label>
              </div>
              <button className="primary" disabled={busy}>
                Publish opening
              </button>
            </form>
          )}
          {modal.review && (
            <>
              <h2>{modal.a.name}</h2>
              <p>
                {modal.review.title} · {modal.a.stage}
              </p>
              {modal.a.resume ? (
                <a
                  rel="noopener noreferrer"
                  target="_blank"
                  href={modal.a.resume}
                >
                  View sample resume ↗
                </a>
              ) : (
                <p>No resume linked</p>
              )}
              <div className="actions">
                {modal.a.stage === "Applied" && (
                  <button
                    className="primary"
                    onClick={() => stage(modal.review, "Shortlisted")}
                  >
                    Shortlist
                  </button>
                )}
                {modal.a.stage === "Shortlisted" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      stage(
                        modal.review,
                        "Interview",
                        new Date(e.target.when.value).toISOString(),
                      );
                    }}
                  >
                    <label>
                      Interview time (local)
                      <input name="when" type="datetime-local" required />
                    </label>
                    <button className="primary">Schedule interview</button>
                  </form>
                )}
                {modal.a.stage === "Interview" && (
                  <button
                    className="primary"
                    onClick={() => stage(modal.review, "Offered")}
                  >
                    Mark offered
                  </button>
                )}
                {!["Rejected", "Offered"].includes(modal.a.stage) && (
                  <button onClick={() => stage(modal.review, "Rejected")}>
                    Reject
                  </button>
                )}
              </div>
            </>
          )}
        </dialog>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
