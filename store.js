import { MongoClient } from "mongodb";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";

import { seed } from "./seed.js";
export { seed };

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
