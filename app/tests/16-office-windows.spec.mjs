import fs from "node:fs";
import path from "node:path";
import { unzipSync, zipSync } from "fflate";
import { test, expect, corpus, repoRoot } from "./helpers.mjs";
import { LocalServer } from "../src/main/server.js";

test.skip(process.platform !== "win32", "Windows Office adapter");

test("normal broker does not serve the fixture editor", async () => {
  const server = new LocalServer({ appRoot: path.join(repoRoot, "app/src/renderer") });
  for (const url of ["/viewers/office.html", "/viewers/dist/office.js", "/viewers/%6Fffice.html",
    "/viewers/office-check.html", "/viewers/dist/office-check.js", "/app/%76iewers/office.html"]) {
    const request = { url, method: "GET", headers: { host: "127.0.0.1:0" } };
    await expect(server.handleUi(request, {})).rejects.toMatchObject({ status: 404 });
  }
  server.officeFixtureMode = true;
  await expect(server.handleUi({ url: "/app/%76iewers/office.html", method: "GET",
    headers: { host: "127.0.0.1:0" } }, {})).rejects.toMatchObject({ status: 404 });
});

test("sandboxed Office edits produce in-memory copies only", async ({ ctx }) => {
  const { page } = ctx;
  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.sandbox = "allow-scripts";
    frame.id = "office-test";
    frame.src = "/viewers/office.html";
    window.addEventListener("message", event => {
      if (event.source === frame.contentWindow && event.origin === "null") window.officeReply = event.data;
    });
    document.body.append(frame);
  });
  const frame = page.frameLocator("#office-test");
  const button = frame.getByRole("button");
  await expect(button).toBeVisible();
  await page.waitForFunction(() => window.officeReply?.type === "ready", null, { timeout: 5000 });
  const child = page.frames().find(f => f.url().endsWith("/office.html"));
  expect(await child.evaluate(async () => [
    self.origin, typeof window.require, typeof window.localstudio,
    await fetch("/app/").then(() => "allowed", () => "blocked"),
  ])).toEqual(["null", "undefined", "undefined", "blocked"]);
  const send = async (format, bytes) => {
    await page.evaluate(({ format, data }) => {
      window.officeReply = null;
      document.querySelector("#office-test").contentWindow.postMessage({
        type: "office-open", format, bytes: Uint8Array.from(atob(data), c => c.charCodeAt(0)),
      }, "*");
    }, { format, data: Buffer.from(bytes).toString("base64") });
  };
  for (const [format, part] of [["docx","word/document.xml"], ["xlsx","xl/worksheets/sheet1.xml"], ["pptx","ppt/slides/slide1.xml"]]) {
    const file = path.join(corpus, "generated", "complex." + format);
    const bytes = fs.readFileSync(file);
    const before = unzipSync(bytes);
    await send(format, bytes);
    const input = frame.locator("input").first();
    await expect(input).toBeVisible();
    const edit = " اردو <Office> & " + format + " ";
    await input.fill(edit);
    await button.click();
    await page.waitForFunction(() => window.officeReply?.type === "office-candidate", null, { timeout: 5000 });
    const candidate = Buffer.from(await page.evaluate(() => Array.from(window.officeReply.bytes)));
    const after = unzipSync(candidate);
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    for (const key of Object.keys(before)) {
      if (key !== part) expect(Buffer.from(after[key]).equals(before[key]), key).toBe(true);
    }
    const xml = Buffer.from(after[part]).toString();
    expect(xml).toContain("&lt;Office&gt; &amp;");
    if (format === "xlsx") {
      const formulas = text => text.match(/<f\b[^>]*>[^<]+<\/f>/g);
      const workbookFormulas = parts => Object.keys(parts).filter(n => n.startsWith("xl/worksheets/sheet"))
        .flatMap(n => formulas(Buffer.from(parts[n]).toString()) || []);
      expect(workbookFormulas(before)).toContain("<f>SUM(Data!B2:B11)</f>");
      expect(workbookFormulas(after)).toEqual(workbookFormulas(before));
    }
    // Discard the entire editing context and reopen from the retained copy.
    await page.evaluate(() => {
      window.officeReply = null;
      const editor = document.querySelector("#office-test");
      editor.src = editor.src;
    });
    await page.waitForFunction(() => window.officeReply?.type === "ready", null, { timeout: 5000 });
    await expect(frame.locator("input")).toHaveCount(0);
    await send(format, candidate);
    await expect(input).toHaveValue(edit);
    expect(fs.readFileSync(file).equals(bytes)).toBe(true);
    console.log(format, "edited, reopened and compared", Object.keys(after).length, "parts");
    for (const invalid of [Buffer.from("bad zip"), zipSync({ ...before, [part]: Buffer.from("<!DOCTYPE x><x/>") }),
      zipSync({ ...before, "word/vbaProject.bin": new Uint8Array([1]) })]) {
      await send(format, invalid);
      await page.waitForFunction(() => window.officeReply?.type === "failed", null, { timeout: 5000 });
      await expect(button).toBeDisabled();
      await expect(frame.locator("input")).toHaveCount(0);
    }
  }
});
