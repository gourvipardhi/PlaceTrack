import { MongoClient } from "mongodb";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";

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

// One small demo cohort per store. Optimistic writes prevent stale updates.
export async function openStore(uri = process.env.MONGODB_URI, dir = "data") {
  if (uri) {
    const client = await MongoClient.connect(uri);
    const collection = client.db().collection("placetrack_demo");
    const key = { _id: "cohort" };
    await collection.updateOne(key, { $setOnInsert: seed() }, { upsert: true });
    return {
      read: () => collection.findOne(key),
      close: () => client.close(),
      async save(state) {
        const version = state.version++;
        return (
          (await collection.replaceOne({ ...key, version }, state))
            .matchedCount === 1
        );
      },
    };
  }
  await mkdir(dir, { recursive: true });
  const path = dir + "/demo.json";
  const read = async () => JSON.parse(await readFile(path, "utf8"));
  try {
    await read();
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    await writeFile(path, JSON.stringify(seed()));
  }
  let queue = Promise.resolve();
  return {
    read,
    close: async () => {},
    save(state) {
      const task = queue.then(async () => {
        if ((await read()).version !== state.version) return false;
        state.version++;
        const temp = path + randomUUID();
        await writeFile(temp, JSON.stringify(state));
        await rename(temp, path);
        return true;
      });
      queue = task.catch(() => {});
      return task;
    },
  };
}
