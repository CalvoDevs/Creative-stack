import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, lstat, mkdir, open } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import type { Readable } from "node:stream";

export class Stop extends Error {}

// Walk from the root rather than calling recursive mkdir through unchecked ancestors.
// A sticky system temp ancestor is safe only for an already owned child.
export async function checkedDirectory(path: string, mode: "probe" | "create" | "existing", message: string): Promise<void> {
  try {
    if (!isAbsolute(path) || path === "/" || resolve(path) !== path || path.includes("\0")) throw new Error();
    const parts = path.slice(1).split("/");
    const uid = process.getuid!();
    let current = "/";
    for (const [index, part] of parts.entries()) {
      current = join(current, part);
      let info = await lstat(current).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT" || mode === "existing") throw error;
        return undefined;
      });
      if (!info) {
        const parentPath = resolve(current, "..");
        const parent = await lstat(parentPath);
        if ((parent.mode & 0o022) && parent.uid !== uid) throw new Error();
        if (mode === "probe") {
          await access(parentPath, constants.W_OK | constants.X_OK);
          return;
        }
        await mkdir(current, { mode: 0o700 });
        info = await lstat(current);
      }
      const last = index === parts.length - 1;
      const stickyAncestor = !last && info.uid === 0 && Boolean(info.mode & 0o1000);
      if (!info.isDirectory() || (info.uid !== uid && info.uid !== 0) ||
          (last && info.uid !== uid) || ((info.mode & 0o022) && !stickyAncestor)) throw new Error();
    }
    await access(path, constants.W_OK | constants.X_OK);
  } catch {
    throw new Stop(message);
  }
}

export async function lockDirectory(path: string, message: string) {
  const handle = await open(path, constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn("/usr/bin/flock", ["-nx", "3"], { stdio: ["ignore", "ignore", "ignore", handle.fd] });
      child.once("error", reject);
      child.once("exit", code => code === 0 ? resolve() : reject(new Stop(message)));
    });
    return handle;
  } catch (error) { await handle.close(); throw error; }
}

export const outputError = "Output directory must be an absolute, normalized path with trusted, non-symlink directories.";

export const originalSizeLimit = 32 * 1024 * 1024;
export const originalSizeError = "The Flow original exceeds 32 MiB. Inspect the image in Flow; do not resubmit.";

export type OriginalDownload = {
  url(): string;
  createReadStream(): Promise<Readable>;
  suggestedFilename?(): string;
  assertAvailable?(): void;
};

export async function saveOriginal(download: OriginalDownload, directory: string, id: string, compare: (bytes: Buffer) => void | Promise<void>, beforeWrite: () => Promise<void>): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    const input = await download.createReadStream();
    for await (const chunk of input) {
      size += chunk.length;
      if (size > originalSizeLimit) throw new Stop(originalSizeError);
      chunks.push(chunk);
    }
  } catch (error) {
    throw new Stop(`Flow original download failed. ${error instanceof Stop ? error.message : "Could not read the staged file. Nothing was saved."}`);
  }
  const bytes = Buffer.concat(chunks);
  await compare(bytes);
  const extension = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png"
    : bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? "jpg"
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp" : undefined;
  if (!extension) throw new Stop("Flow's download was not a PNG, JPEG or WebP original. Nothing was saved.");

  await checkedDirectory(directory, "existing", outputError);
  // Keep the validated directory open and make the final exclusive write relative to that descriptor (Linux).
  const dir = await open(directory, constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try {
    const name = `flow-${id}.${extension}`;
    await beforeWrite();
    download.assertAvailable?.();
    const file = await open(`/proc/self/fd/${dir.fd}/${name}`, "wx", 0o600);
    try { await file.writeFile(bytes); }
    finally { await file.close(); }
    return join(directory, name);
  } finally {
    await dir.close();
  }
}
