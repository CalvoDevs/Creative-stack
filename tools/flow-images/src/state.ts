import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { open, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { checkedDirectory, lockDirectory, Stop } from "./files.js";

const digest = z.string().regex(/^[0-9a-f]{64}$/);
const schema = z.strictObject({
  hashes: z.array(digest).max(4096),
  job: z.strictObject({ id: z.uuid(), promptHash: digest, state: z.enum(["uncertain", "saved", "failed", "resolved"]), detail: z.string().max(4096) }),
});
export type Ledger = z.infer<typeof schema>;
const message = "Flow submission state is unavailable. Inspect the state file and project before generating again.";
const flags = constants.O_NOFOLLOW | constants.O_NONBLOCK;

export function stateStore(directory: string) {
  const path = join(directory, "state.json");
  const store = {
    async clearOrRestore(previous: Ledger | undefined) {
      if (previous) return store.write(previous);
      try {
        const dir = await open(directory, constants.O_DIRECTORY | constants.O_NOFOLLOW);
        try { await unlink(`/proc/self/fd/${dir.fd}/state.json`); await dir.sync(); }
        finally { await dir.close(); }
      } catch { throw new Stop(message); }
    },
    async lock() {
      await checkedDirectory(directory, "create", message);
      return lockDirectory(directory, "Another flow-images server is modifying submission state.");
    },
    async read(): Promise<Ledger | undefined> {
      try {
        await checkedDirectory(directory, "probe", message);
        const handle = await open(path, constants.O_RDONLY | flags).catch((e: NodeJS.ErrnoException) => {
          if (e.code === "ENOENT") return undefined;
          throw e;
        });
        if (!handle) return undefined;
        try {
          const info = await handle.stat();
          if (!info.isFile() || info.uid !== process.getuid!() || (info.mode & 0o777) !== 0o600 || info.nlink !== 1 || info.size > 300_000) throw new Error();
          return schema.parse(JSON.parse(await handle.readFile("utf8")));
        } finally { await handle.close(); }
      } catch { throw new Stop(message); }
    },
    async write(ledger: Ledger): Promise<void> {
      const temp = join(directory, `.state-${randomUUID()}`);
      let created = false;
      try {
        await checkedDirectory(directory, "create", message);
        const dir = await open(directory, constants.O_DIRECTORY | constants.O_NOFOLLOW);
        try {
          const file = await open(temp, "wx", 0o600);
          created = true;
          try { await file.writeFile(JSON.stringify(schema.parse(ledger))); await file.sync(); }
          finally { await file.close(); }
          await rename(temp, path);
          created = false;
          await dir.sync();
        } finally { await dir.close(); }
      } catch {
        if (created) await unlink(temp).catch(() => {});
        throw new Stop(message);
      }
    },
  };
  return store;
}
