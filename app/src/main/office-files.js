"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const limit = 8 * 1024 * 1024;
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const random = () => crypto.randomBytes(24).toString("hex");
function requireSafe(ok, message) {
  if (!ok) throw new Error(message);
}
function folderId(dir) {
  const info = fs.lstatSync(dir, { bigint: true });
  requireSafe(info.isDirectory() && !info.isSymbolicLink() && info.ino !== 0n, "Cannot verify working folder identity.");
  return info.dev + ":" + info.ino;
}

function localPath(file, format) {
  requireSafe(typeof file === "string" && /^[A-Za-z]:\\/.test(file) &&
    file.slice(3).split("\\").every(s => s && !/[<>:"/|?*\x00-\x1f]|[ .]$/.test(s) &&
      !/^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$)(?:\.|$)/i.test(s)),
  "Choose a local file with a safe Windows name.");
  const ext = path.extname(file).slice(1).toLowerCase();
  requireSafe(["docx","xlsx","pptx"].includes(ext) && (!format || format === ext), "Choose the matching DOCX, XLSX or PPTX extension.");
  for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const info = fs.lstatSync(dir);
    requireSafe(info.isDirectory() && !info.isSymbolicLink(), "Choose a folder without links or junctions.");
  }
  return ext;
}

function snapshot(file) {
  const info = fs.lstatSync(file, { bigint: true });
  requireSafe(info.isFile() && !info.isSymbolicLink(), "Choose a regular file.");
  const fd = fs.openSync(file, "r");
  try {
    const stat = fs.fstatSync(fd, { bigint: true });
    requireSafe(stat.dev === info.dev && stat.ino === info.ino && stat.size > 0 && stat.size <= limit, "File changed, empty or over 8 MiB.");
    const bytes = Buffer.alloc(Number(stat.size));
    for (let used = 0; used < bytes.length;) {
      const count = fs.readSync(fd, bytes, used, bytes.length - used, used);
      requireSafe(count > 0, "Incomplete read.");
      used += count;
    }
    const final = fs.fstatSync(fd, { bigint: true });
    requireSafe(final.size === stat.size && final.mtimeNs === stat.mtimeNs, "File changed during read.");
    return { bytes, digest: sha(bytes), identity: stat.dev + ":" + stat.ino };
  } finally {
    fs.closeSync(fd);
  }
}

// Only unlink the regular file created by this operation. Never sweep directories.
function removeOwned(file, identity) {
  const s = fs.lstatSync(file, { bigint: true, throwIfNoEntry: false });
  if (!s) return;
  requireSafe(s.isFile() && s.ino !== 0n && s.dev + ":" + s.ino === identity,
    "Temporary file identity changed. Cleanup stopped.");
  fs.unlinkSync(file);
}
function writeNew(file, bytes, write = fs.writeSync) {
  const fd = fs.openSync(file, "wx", 0o600);
  let identity;
  try {
    try {
      const s = fs.fstatSync(fd, { bigint: true });
      identity = s.dev + ":" + s.ino;
      for (let pos = 0; pos < bytes.length;) {
        const count = write(fd, bytes, pos, bytes.length - pos, pos);
        requireSafe(count > 0 && count <= bytes.length - pos, "Incomplete write.");
        pos += count;
      }
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    const check = snapshot(file);
    requireSafe(check.identity === identity && check.digest === sha(bytes), "Write verification failed.");
    return identity;
  } catch (e) {
    try {
      if (identity) removeOwned(file, identity);
    } catch {
      throw new Error("Write failed. Temporary file cleanup could not be verified.");
    }
    throw e;
  }
}

class OfficeFiles {
  constructor(root, verify) {
    this.root = root;
    this.verify = verify;
    this.sessions = new Map();
    fs.mkdirSync(root, { recursive: true, mode: 0o700 });
    this.rootId = folderId(root);
    this.abandoned = fs.readdirSync(root, { withFileTypes: true })
      .filter(item => item.isDirectory() && /^[a-f0-9]{48}$/.test(item.name)).length;
  }

  async open(file) {
    const format = localPath(file);
    const source = snapshot(file);
    const fields = await this.verify(source.bytes, format);
    const current = snapshot(file);
    requireSafe(current.identity === source.identity && current.digest === source.digest,
      "Source changed during validation. Reopen the document.");
    requireSafe(folderId(this.root) === this.rootId, "Working folder changed.");
    const id = random(), dir = path.join(this.root, id);
    const copy = path.join(dir, "original." + format);
    fs.mkdirSync(dir, { mode: 0o700 });
    const dirId = folderId(dir);
    try {
      const owned = writeNew(copy, source.bytes);
      this.sessions.set(id, { file, format, copy, owned, dirId, digest: source.digest, identity: source.identity, fields: new Map(fields) });
      return { id, format, name: path.basename(file), bytes: source.bytes, fields };
    } catch (error) {
      try { if (folderId(dir) === dirId) fs.rmdirSync(dir); } catch { /* retain unknown entries */ }
      throw error;
    }
  }

  session(id) {
    const s = this.sessions.get(id);
    requireSafe(s, "Invalid or expired Office session.");
    return s;
  }

  original(s) {
    requireSafe(folderId(this.root) === this.rootId && folderId(path.dirname(s.copy)) === s.dirId, "Working folder changed.");
    const src = snapshot(s.file), work = snapshot(s.copy);
    requireSafe(src.digest === s.digest && src.identity === s.identity && work.digest === s.digest && work.identity === s.owned,
      "Source or working copy changed. Reopen the document.");
    return work.bytes;
  }

  // Freeze a separate shell-approved edit list before requesting any candidate.
  authorize(id, edits) {
    const s = this.session(id);
    s.approved = null;
    requireSafe(Array.isArray(edits) && edits.length && edits.length <= s.fields.size, "No valid edits.");
    const map = new Map();
    let chars = 0;
    for (const item of edits) {
      requireSafe(Array.isArray(item) && item.length === 2, "Invalid edit.");
      const [key, value] = item;
      requireSafe(s.fields.has(key) && !map.has(key) && typeof value === "string" && value.isWellFormed() &&
        value !== s.fields.get(key) && value.length <= 32767 && (chars += value.length) <= 200000 &&
        !/[\x00-\x1f\ufffe\uffff]/.test(value), "Invalid or excessive text edits.");
      map.set(key, value);
    }
    s.approved = [...map];
  }

  async save(id, candidate, choose) {
    const s = this.session(id);
    const edits = s.approved;
    s.approved = null;
    requireSafe(edits && candidate instanceof Uint8Array && candidate.length && candidate.length <= limit,
      "Review edits before saving. Maximum output is 8 MiB.");
    const bytes = Buffer.from(candidate);
    const digest = sha(bytes);
    const source = this.original(s);
    await this.verify(source, s.format, edits, bytes);
    this.session(id);
    const target = await choose(path.parse(s.file).name + "-edited." + s.format, s.format);
    if (!target) return { canceled: true };
    this.session(id);
    localPath(target, s.format);
    requireSafe(target.toLowerCase() !== s.file.toLowerCase() && !fs.existsSync(target), "Choose a new filename. Existing files cannot be replaced.");
    const dir = path.dirname(target);
    const relative = path.relative(this.root, dir);
    requireSafe(path.isAbsolute(relative) || relative === ".." || relative.startsWith(".." + path.sep),
      "Choose a folder outside session storage.");
    this.original(s);
    const stage = path.join(dir, ".localstudio-" + random() + ".tmp");
    const owned = writeNew(stage, bytes);
    // Remove the second name before asynchronous validation. Never unlink a
    // published destination by path, even if a later read or verification fails.
    try {
      fs.linkSync(stage, target);
    } catch (error) {
      try { removeOwned(stage, owned); }
      catch { throw new Error("Publication failed. Check the destination folder for a retained temporary file."); }
      if (error.code === "EEXIST") throw new Error("Choose a new filename. Existing files cannot be replaced.");
      throw new Error("Cannot create a new hard link. Choose a writable local NTFS folder with hard-link support.");
    }
    try {
      removeOwned(stage, owned);
    } catch {
      throw new Error("Unverified output: " + path.basename(target) + ". Staging cleanup failed. Do not use this copy.");
    }
    try {
      const final = snapshot(target);
      requireSafe(final.identity === owned && final.digest === digest, "Saved copy changed.");
      await this.verify(source, s.format, edits, final.bytes);
      this.original(s);
      const last = snapshot(target);
      requireSafe(last.identity === owned && last.digest === digest, "Saved copy changed.");
      return { saved: path.basename(target), sha256: digest };
    } catch {
      throw new Error("Copy failed final verification. Do not use: " + path.basename(target));
    }
  }

  close(id) {
    const s = this.session(id);
    this.sessions.delete(id);
    const dir = path.dirname(s.copy);
    try {
      requireSafe(folderId(this.root) === this.rootId && folderId(dir) === s.dirId, "Working folder changed.");
      removeOwned(s.copy, s.owned);
      if (folderId(dir) === s.dirId) fs.rmdirSync(dir);
    } catch {
      throw new Error("Document closed. Working folder cleanup incomplete. Retained files require review.");
    }
  }
}

module.exports = { OfficeFiles, writeNew, snapshot, localPath };
