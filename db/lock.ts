import { existsSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
// Embedded PostgreSQL has a single writer. Also guard migrations run by npm scripts.
export function claimLocalStore(directory: string) {
  const file = directory + ".pid";
  if (existsSync(file)) {
    const pid = Number(readFileSync(file, "utf8"));
    if (pid === process.pid) return;
    if (!Number.isSafeInteger(pid) || pid <= 0)
      throw Error("Invalid local database lock");
    try {
      process.kill(pid, 0);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ESRCH") throw e;
      unlinkSync(file);
    }
    if (existsSync(file))
      throw Error(
        "Local database in use by process " +
          pid +
          ". Stop the existing server or select another AIRBELL_LOCAL_DB.",
      );
  }
  writeFileSync(file, String(process.pid), { flag: "wx" });
  process.once("exit", () => {
    if (existsSync(file) && readFileSync(file, "utf8") === String(process.pid))
      unlinkSync(file);
  });
}
