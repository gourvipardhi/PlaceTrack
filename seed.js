export function seed() {
  const future = (days) => new Date(Date.now() + days * 86400000).toISOString();
  const jobs = [
    [
      "Orbit Labs",
      "Associate Software Engineer",
      "Bengaluru",
      8.5,
      7,
      "Java, REST APIs, SQL",
    ],
    [
      "Orbit Labs",
      "Full Stack Developer",
      "Pune",
      7,
      7.5,
      "React, Node.js, MongoDB",
    ],
    ["Forma", "Product Engineer", "Remote", 11, 8.5, "TypeScript, React, Git"],
    [
      "Northwind",
      "Backend Developer",
      "Hyderabad",
      9,
      7,
      "C#, .NET, SQL Server",
    ],
    [
      "Aster Cloud",
      "Cloud Engineering Intern",
      "Remote",
      6,
      7.5,
      "Azure, Linux, CI/CD",
    ],
    [
      "Pine Studio",
      "Frontend Engineer",
      "Noida",
      8,
      6,
      "JavaScript, CSS, React",
    ],
    [
      "Delta Works",
      "Graduate Engineer",
      "Gurugram",
      7,
      7,
      "Java, testing, SQL",
    ],
  ].map(([company, title, city, pay, min, skills], i) => ({
    company,
    title,
    city,
    pay,
    min,
    skills,
    id: String(i),
    deadline: future(4 + i * 2).slice(0, 10),
    open: true,
    year: 2027,
    owner: i < 2 ? "recruiter" : "admin",
  }));
  return {
    version: 0,
    jobs,
    student: { name: "Ananya Rao", year: 2027, cgpa: 8.1, resume: "" },
    applications: ["Interview", "Shortlisted", "Applied", "Offered"].map(
      (stage, i) => ({
        job: String(i + 3),
        stage,
        interview: i === 0 ? future(2) : null,
        applied: future(-6 + i),
        resume: "",
      }),
    ),
  };
}
