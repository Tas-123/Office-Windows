import { _electron, expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { electronArgs } from "../scripts/run.mjs";
import { corpus, outRoot, open, snapshot, workCopy } from "./helpers.mjs";

test.skip(process.platform !== "win32", "Native Windows smoke test");

test("visible sandboxed shell, built-in files, Office unavailable, close and reopen", async () => {
  fs.mkdirSync(outRoot, { recursive: true });
  const base = fs.mkdtempSync(path.join(outRoot, "Windows اردو "));
  const userData = path.join(base, "profile");
  const work = path.join(base, "documents");
  fs.mkdirSync(work);
  try {
    for (let run = 1; run <= 2; run++) {
      const app = await _electron.launch({
        args: electronArgs(),
        chromiumSandbox: true,
        env: { ...process.env, LOCALSTUDIO_TEST: "1", LOCALSTUDIO_OFFICE_DEV: "0", LOCALSTUDIO_SHOW: "1", LOCALSTUDIO_USER_DATA: userData },
      });
      const child = app.process();
      let stderr = "";
      child.stderr.on("data", (chunk) => { stderr += chunk; });
      const errors = [];
      try {
        const page = await app.firstWindow();
        page.on("pageerror", (err) => errors.push(err.message));
        await page.waitForFunction(() => Boolean(window.lsTest));
        const ctx = { page, work };
        const prefs = await app.evaluate(({ BrowserWindow, app }) => {
          const win = BrowserWindow.getAllWindows()[0];
          const { sandbox, nodeIntegration, contextIsolation } = win.webContents.getLastWebPreferences();
          return { visible: win.isVisible(), sandbox, nodeIntegration, contextIsolation, unsafe: app.commandLine.hasSwitch("no-sandbox") };
        });
        expect(prefs).toEqual({ visible: true, sandbox: true, nodeIntegration: false, contextIsolation: true, unsafe: false });
        await expect(page.locator("#open-big")).toBeVisible();
        await expect(page.locator("#office-open")).toBeHidden();
        await expect(page.locator("#engine-status")).toContainText("unavailable");
        expect((await snapshot(ctx)).engine.state).toBe("disabled");
        expect(fs.existsSync(path.join(userData, "engine"))).toBe(false);
        expect(JSON.parse(fs.readFileSync(path.join(userData, "ports.json")))).toEqual({ ui: expect.any(Number) });
        if (run === 1) {
          await expect(page.locator("#export-btn")).toBeHidden();
          expect(await page.evaluate(() => typeof window.require)).toBe("undefined");
          // Exercise menu-independent IPC and filters without driving the native dialog.
          await app.evaluate(({ dialog }) => {
            const original = dialog.showOpenDialog;
            dialog.showOpenDialog = async (_win, options) => {
              dialog.showOpenDialog = original;
              globalThis.smokeFilters = options.filters.flatMap((f) => f.extensions);
              return { canceled: true, filePaths: [] };
            };
          });
          await page.click("#open-big");
          await expect.poll(() => app.evaluate(() => globalThis.smokeFilters)).toContain("txt");
          expect(await app.evaluate(() => globalThis.smokeFilters)).not.toContain("docx");
          await page.click("#convert-tab");
          await expect(page.locator("#cv-add")).toBeVisible();
          await page.click("#home-tab");
          for (const [file, kind] of [["text/notes.txt", "text"], ["generated/picture.png", "image"], ["generated/minimal.pdf", "pdf"]]) {
            const copy = workCopy(ctx, path.join(corpus, file), "نمونہ " + path.basename(file));
            const { tab } = await open(ctx, copy, 25000);
            expect(tab).toMatchObject({ kind, loaded: true, failed: false });
            console.log(kind, "loaded", tab.loadMs, "ms");
          }
          const office = workCopy(ctx, path.join(corpus, "generated/complex.docx"));
          const { result } = await open(ctx, office);
          expect(result.ok).toBe(false);
          expect(result.error).toContain("unavailable");
          const markdown = workCopy(ctx, path.join(corpus, "text/readme.md"));
          const routes = await page.evaluate(async ([doc, md]) => {
            const { convert } = window.localstudio;
            const plan = await convert.plan(md);
            const denied = await convert.plan(doc);
            await convert.release([plan.id]);
            return [plan.targets.map((t) => t.id), denied.ok, (await convert.engine({ target: "pdf" })).ok];
          }, [office, markdown]);
          expect(routes).toEqual([["html"], false, false]);
          expect((await snapshot(ctx)).tabs).toHaveLength(3);
        } else {
          await expect(page.locator("#recents")).toContainText("notes.txt");
        }
        const exit = new Promise((resolve) => child.once("exit", resolve));
        await page.click("#home-tab");
        await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
        expect(await exit).toBe(0);
        expect(errors).toEqual([]);
        expect(stderr).not.toMatch(/unhandled|wopi\.sock|cool\.sock|bwrap|coolwsd|\[engine\]/i);
        console.log("Run", run, prefs, "exit 0");
      } finally {
        if (child.exitCode === null) await app.close().catch(() => {});
      }
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 });
  }
});
