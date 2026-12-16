import { cp, copyFile, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";

const exported = path.resolve("..", "mobile", "dist");
const publicDir = path.resolve("public");
const expoDir = path.join(publicDir, "expo");

await rm(expoDir, { recursive: true, force: true });
await mkdir(expoDir, { recursive: true });

for (const entry of await readdir(exported, { withFileTypes: true })) {
  const source = path.join(exported, entry.name);
  if (entry.name === "index.html") {
    await copyFile(source, path.join(expoDir, entry.name));
    continue;
  }
  const destination = path.join(publicDir, entry.name);
  await rm(destination, { recursive: true, force: true });
  await cp(source, destination, { recursive: true });
}
