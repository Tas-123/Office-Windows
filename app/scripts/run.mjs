#!/usr/bin/env node
// Development launcher. Starts Electron with the Chromium sandbox when the
// system allows it. Fail closed if the Linux preflight detects restrictions.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const electron = createRequire(import.meta.url)("electron");

/** Can Chromium's sandbox initialise for an unpackaged Electron binary? */
export function sandboxUsable() {
  if (process.platform !== "linux") return true;
  const helper = path.join(path.dirname(electron), "chrome-sandbox");
  try {
    const stat = fs.statSync(helper);
    if (stat.uid === 0 && (stat.mode & 0o4000) !== 0) return true; // setuid-root helper
  } catch {
    /* no helper */
  }
  try {
    const restricted = fs.readFileSync("/proc/sys/kernel/apparmor_restrict_unprivileged_userns", "utf8").trim();
    if (restricted === "1") return false; // Ubuntu 24.04+: needs helper or an AppArmor profile
  } catch {
    /* knob absent: user namespaces are governed by the next check */
  }
  try {
    return fs.readFileSync("/proc/sys/kernel/unprivileged_userns_clone", "utf8").trim() !== "0";
  } catch {
    return true;
  }
}

export function electronArgs(extra = []) {
  if (!sandboxUsable()) throw new Error("Chromium sandbox unavailable. Check Linux sandbox configuration.");
  return [appDir, ...extra];
}

if (process.argv[1] && path.relative(fileURLToPath(import.meta.url), path.resolve(process.argv[1])) === "") {
  const child = spawn(electron, electronArgs(process.argv.slice(2)), { stdio: "inherit" });
  child.on("error", (error) => { console.error(error); process.exitCode = 1; });
  child.on("exit", (code) => { process.exitCode = code ?? 1; });
}
