import { execFileSync } from "node:child_process";
import { globSync } from "node:fs";

const files = globSync(["src/**/*.js", "scripts/**/*.mjs", "tests/**/*.mjs", "playwright.config.mjs"], {
  exclude: ["src/renderer/viewers/dist/**"],
});
if (!files.length) throw new Error("No application files found");
for (const file of files) execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
console.log("Syntax checked", files.length, "files");
