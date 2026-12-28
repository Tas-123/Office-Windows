import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { unzipSync, zipSync } from "fflate";
import { test, expect, corpus } from "./helpers.mjs";
import { OfficeFiles, writeNew, localPath } from "../src/main/office-files.js";

test.skip(process.platform !== "win32", "Windows Office development workflow");
test.use({ officeDev: true });
const fixture = ext => fs.readFileSync(path.join(corpus, "generated", "complex." + ext));
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
const editedParts = { docx: "word/document.xml", xlsx: "xl/worksheets/sheet1.xml", pptx: "ppt/slides/slide1.xml" };
async function select(ctx, file, target) {
  await ctx.app.evaluate(({ dialog }, { file, target }) => {
    dialog.showOpenDialog = async () => ({ canceled: !file, filePaths: file ? [file] : [] });
    dialog.showSaveDialog = async (_w, opts) => {
      globalThis.suggestion = opts.defaultPath;
      return { canceled: !target, filePath: target };
    };
  }, { file, target });
}
const state = page => page.locator("#office-status");
async function waitResult(page, pending) {
  await expect(state(page)).not.toContainText(pending, { timeout: 30000 });
  return state(page).textContent();
}
for (const ext of Object.keys(editedParts)) {
  test("visible Save As and reopen " + ext, async ({ ctx }) => {
    const { page, work, app, userData } = ctx;
    const original = path.join(work, "تجربہ original." + ext);
    const target = path.join(work, "دستاویز new." + ext);
    const bytes = fixture(ext);
    await expect(page.locator("#engine-status")).toContainText("Experimental Office editing");
    fs.writeFileSync(original, bytes);
    await select(ctx, original, target);
    await page.click("#office-open");
    expect(await waitResult(page, "Select a file")).toContain("Edit existing");
    const root = path.join(userData, "office-work");
    const [id] = fs.readdirSync(root);
    expect(id).toMatch(/^[a-f0-9]{48}$/);
    expect(hash(fs.readFileSync(path.join(root, id, "original."+ext)))).toBe(hash(bytes));
    const frame = page.frameLocator("#office-panel iframe");
    const input = frame.locator("input").first();
    const value = (ext === "xlsx" ? "=1+1 " : "  ") + "اردو <Welcome> & English " + ext;
    await input.fill(value);
    await expect(page.locator("#office-title")).toContainText("Unsaved");
    await page.click("#office-save");
    await expect(page.locator("#office-changes")).toContainText(value.trim());
    await page.click("#office-confirm");
    await expect(state(page)).toContainText("Verified new copy", { timeout: 32000 });
    expect(await app.evaluate(() => globalThis.suggestion)).toBe("تجربہ original-edited." + ext);
    expect(hash(fs.readFileSync(original))).toBe(hash(bytes));
    const before = unzipSync(bytes), after = unzipSync(fs.readFileSync(target));
    if (ext === "xlsx") {
      const sheet = Buffer.from(after[editedParts.xlsx]).toString();
      expect(sheet).toMatch(/<c r="A1"[^>]*t="inlineStr"><is><t[^>]*>=1\+1 /);
    }
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    for (const [name, part] of Object.entries(before)) {
      if (name !== editedParts[ext]) expect(hash(after[name]), name).toBe(hash(part));
    }
    await page.click("#office-close");
    await expect(page.locator("#office-panel")).not.toBeVisible();
    expect(fs.readdirSync(root)).toEqual([]);
    await select(ctx, target, null);
    await page.click("#office-open");
    expect(await waitResult(page, "Select a file")).toContain("Edit existing");
    await expect(input).toHaveValue(value);
    if (ext === "xlsx") {
      await input.fill("=1+1");
      await page.click("#office-save");
      await page.click("#office-cancel");
      await expect(state(page)).toContainText("canceled");
      await page.click("#office-save");
      await page.click("#office-confirm");
      await expect(state(page)).toContainText("canceled", { timeout: 20000 });
      await page.click("#office-close");
      await expect(page.locator("#office-panel")).toBeVisible();
      await page.evaluate(() => window.localstudio.testControl({ answers: [1] }));
    }
    await page.click("#office-close");
    await expect(page.locator("#office-panel")).not.toBeVisible();
    expect(fs.readdirSync(root)).toEqual([]);
    console.log(ext, "original SHA-256 preserved, verified output reopened", Object.keys(after).length, "parts");
  });
}

test("working sessions, collisions, interrupted writes and verification failures", async ({ ctx }) => {
  const dir = path.join(ctx.work,"private");
  const orphan = path.join(dir, "b".repeat(48));
  fs.mkdirSync(orphan,{ recursive:true });
  let calls = 0, fail = 0;
  // Isolate filesystem behavior from the separate desktop validation tests.
  const broker = new OfficeFiles(dir, async () => {
    if (++calls === fail) throw new Error("Independent reopen failed");
    return [["a","original"]];
  });
  expect(broker.abandoned).toBe(1);
  const source = path.join(ctx.work,"source.docx"), output = path.join(ctx.work,"new.docx");
  const bytes = fixture("docx");
  await expect(broker.open(source)).rejects.toThrow(/ENOENT/);
  expect(() => localPath(source+".exe")).toThrow();
  expect(() => localPath(source+":stream.docx")).toThrow();
  fs.writeFileSync(source, bytes);
  const a = await broker.open(source), b = await broker.open(source);
  expect(a.id).not.toBe(b.id);
  expect(() => broker.close("bad")).toThrow();
  expect(() => broker.authorize(a.id,[["fake","new"]])).toThrow();
  const allow = () => broker.authorize(a.id,[["a","new"]]);
  allow();
  await expect(broker.save(b.id, bytes, () => output)).rejects.toThrow(/Review/);
  await expect(broker.save(a.id, Buffer.alloc(0), () => output)).rejects.toThrow();
  for (const name of [source, source.toUpperCase(), source+".xlsx"]) {
    allow();
    await expect(broker.save(a.id, bytes, () => name)).rejects.toThrow();
  }
  fs.writeFileSync(output, "prior");
  allow();
  await expect(broker.save(a.id, bytes, () => output)).rejects.toThrow(/new filename/);
  expect(fs.readFileSync(output,"utf8")).toBe("prior");
  const tmp = path.join(ctx.work,"staging.bin");
  for (const code of ["ENOSPC","EACCES","EINTR","ZERO"]) {
    expect(() => writeNew(tmp, bytes, (fd, data, offset) => {
      if (!offset) return fs.writeSync(fd,data,0,7,0);
      if (code === "ZERO") return 0;
      throw Object.assign(new Error(code), { code });
    })).toThrow();
    expect(fs.existsSync(tmp)).toBe(false);
  }
  writeNew(tmp, bytes, (fd,data,pos,len) => fs.writeSync(fd,data,pos,Math.min(len,512),pos));
  expect(hash(fs.readFileSync(tmp))).toBe(hash(bytes));
  const dest = path.join(ctx.work,"failed.docx");
  allow();
  fail = calls+1;
  await expect(broker.save(a.id,bytes,()=>dest)).rejects.toThrow(/reopen/);
  expect(fs.existsSync(dest)).toBe(false);
  allow();
  fail = calls+2;
  await expect(broker.save(a.id,bytes,()=>dest)).rejects.toThrow(/final verification/);
  expect(fs.readdirSync(ctx.work).some(n => n.startsWith(".localstudio-"))).toBe(false);
  expect(hash(fs.readFileSync(source))).toBe(hash(bytes));
  broker.close(a.id);
  expect(() => broker.session(a.id)).toThrow();
  expect(broker.original(broker.session(b.id))).toEqual(bytes);
  fs.writeFileSync(source,"external change");
  broker.authorize(b.id,[["a","new"]]);
  await expect(broker.save(b.id,bytes,()=>dest)).rejects.toThrow(/changed/);
  broker.close(b.id);
  expect(fs.readdirSync(dir)).toEqual([path.basename(orphan)]);
});


test("cancel, invalid path, oversized input and stale session", async ({ ctx }) => {
  const { page, work } = ctx;
  await select(ctx, null, null);
  await page.click("#office-open");
  await expect(page.locator("#office-panel")).not.toBeVisible();
  const stale = await page.evaluate(() => window.localstudio.office.close("stale"));
  expect(stale.error).toContain("expired");
  for (const [name, data, message] of [
    ["wrong.xls", fixture("xlsx"), "extension"],
    ["wrong.docx", fixture("xlsx"), "mismatch"],
    ["large.docx", Buffer.alloc(8388609), "8 MiB"],
    ["corrupt.docx", Buffer.from("not ZIP"), "ZIP"],
  ]) {
    const file = path.join(work,name);
    fs.writeFileSync(file,data);
    await select(ctx, file, null);
    await page.click("#office-open");
    expect(await waitResult(page,"Select a file")).toContain(message);
    await page.click("#office-close");
    await expect(page.locator("#office-panel")).not.toBeVisible();
  }
});

test("ZIP, XML, relationship and edit tampering are refused in the isolated verifier", async ({ ctx }) => {
  const page = ctx.page;
  await page.evaluate(() => {
    const f = document.createElement("iframe");
    f.sandbox = "allow-scripts";
    f.src = "/viewers/office-check.html";
    document.body.append(f);
  });
  await page.frameLocator('iframe[src="/viewers/office-check.html"]').locator("html").waitFor({ state:"attached" });
  const verifier = page.frames().find(f => f.url().endsWith("/office-check.html"));
  await verifier.waitForFunction(() => typeof window.validateOffice === "function");
  const check = async (bytes, format = "docx", candidate, edits = candidate ? [] : undefined) => verifier.evaluate(
    arg => window.validateOffice(arg),
    { source: Buffer.from(bytes).toString("base64"), format, edits, candidate: candidate && Buffer.from(candidate).toString("base64") });
  const original = fixture("docx"), parts = unzipSync(original), root = "word/document.xml";
  expect((await check(original)).ok).toBe(true);
  const xml = name => Buffer.from(parts[name]).toString();
  const change = (name, value) => zipSync({ ...parts, [name]:Buffer.from(value) });
  const encrypted = Buffer.from(original);
  encrypted[6] |= 1;
  encrypted[encrypted.indexOf(Buffer.from([80,75,1,2]))+8] |= 1;
  const badCRC = Buffer.from(original);
  badCRC[14] ^= 1;
  badCRC[badCRC.indexOf(Buffer.from([80,75,1,2]))+16] ^= 1;
  const missing = { ...parts };
  delete missing[root];
  const duplicate = Buffer.from(zipSync({ ...parts, "word/documenz.xml":parts[root] }));
  for (let i=duplicate.indexOf("word/documenz.xml"); i!==-1; i=duplicate.indexOf("word/documenz.xml")) duplicate.write(root,i);
  const noRoot = xml("_rels/.rels").replace("/officeDocument\"","/image\"");
  const oversizedField = xml(root).replace(/<w:t>[^<]+<\/w:t>/, "<w:t>" + "x".repeat(32768) + "</w:t>");
  const attacks = {
    encrypted, badCRC, duplicate, missing:zipSync(missing), root:change("_rels/.rels",noRoot),
    longField:change(root,oversizedField),
    missingBody:change(root,xml(root).replaceAll("w:body","w:other")),
    wrongRelation:change("_rels/.rels",xml("_rels/.rels").replace("metadata/core-properties","other/core-properties")),
    invalidPath:change("../outside.xml","<x/>"), orphan:change("word/unlinked.xml","<x/>"),
    malformed:change(root,"<document>"), dtd:change("word/styles.xml","<!DOCTYPE a><a/>"),
    macro:change("word/vbaProject.bin","MZ"),
    binary:change("word/media/file.exe","MZ"),
    external:change("_rels/.rels",xml("_rels/.rels").replace("Target=", 'TargetMode="External" Target=')),
    macroType:change("[Content_Types].xml",xml("[Content_Types].xml").replace("wordprocessingml.document","macroEnabled")),
    bomb:change("word/styles.xml","a".repeat(300000)),
    depth:change("word/styles.xml","<a>".repeat(110)+"</a>".repeat(110)),
    count:zipSync(Object.fromEntries(Array.from({length:513},(_,i)=>[i+".xml",Buffer.from("<x/>")]))),
    single:change("word/styles.xml", Buffer.alloc(4194305)),
  };
  for (const [reason, bytes] of Object.entries(attacks)) expect((await check(bytes)).ok, reason).toBe(false);
  const excel = fixture("xlsx"), book = unzipSync(excel);
  const sheet = "xl/worksheets/sheet2.xml";
  const otherNS = Buffer.from(book[sheet]).toString().replace("spreadsheetml/2006/main","other/2006/main");
  expect((await check(zipSync({ ...book, [sheet]: Buffer.from(otherNS) }),"xlsx")).ok).toBe(false);
  const formulas = Buffer.from(book[sheet]).toString();
  expect(formulas).toContain("SUM(");
  const corrupt = zipSync({ ...book, [sheet]: Buffer.from(formulas.replace("SUM(","MAX(")) });
  for (const [source, format, result, changes] of [
    [excel, "xlsx", corrupt, []],
    [original,"docx",original.subarray(0,500),[]],
    [original,"docx",change("word/styles.xml",xml("word/styles.xml")+" "),[]],
    [original,"docx",change("word/new.xml","<x/>"),[]],
    [original,"docx",original,[[root+"#0","never inserted"]]],
    [original,"docx",change(root,xml(root).replace("<w:t>", "<w:t>unexpected")),[]],
  ]) expect((await check(source,format,result,changes)).ok).toBe(false);
});


test("link failures, collision races and replaced output never clobber user files", async ({ ctx }) => {
  const dir = fs.mkdtempSync(path.join(ctx.work, "links-"));
  const file = path.join(dir, "input.docx"), dest = path.join(dir, "output.docx");
  const bytes = fixture("docx");
  fs.writeFileSync(file, bytes);
  let replace = false;
  const files = new OfficeFiles(path.join(dir, "work"), async (_source, _ext, _edits, candidate) => {
    if (candidate && replace && fs.existsSync(dest)) {
      expect(fs.readdirSync(dir).some(n => n.endsWith(".tmp"))).toBe(false);
      fs.renameSync(dest, dest + ".prior");
      fs.writeFileSync(dest, "unrelated", { flag:"wx" });
    }
    return [["a", "original"]];
  });
  const { id } = await files.open(file);
  const save = () => {
    files.authorize(id, [["a","new"]]);
    return files.save(id, bytes, () => dest);
  };
  const link = fs.linkSync;
  try {
    fs.linkSync = () => { throw Object.assign(new Error(), { code:"ENOTSUP" }); };
    await expect(save()).rejects.toThrow(/hard.link support/);
    expect(fs.existsSync(dest)).toBe(false);
    fs.linkSync = (stage, target) => {
      fs.writeFileSync(target, "concurrent", { flag:"wx" });
      link(stage, target);
    };
    await expect(save()).rejects.toThrow(/new filename/);
    expect(fs.readFileSync(dest, "utf8")).toBe("concurrent");
  } finally {
    fs.linkSync = link;
  }
  fs.renameSync(dest, dest + ".concurrent");
  replace = true;
  await expect(save()).rejects.toThrow(/final verification.*output\.docx/);
  expect(fs.readFileSync(dest, "utf8")).toBe("unrelated");
  expect(hash(fs.readFileSync(file))).toBe(hash(bytes));
  expect(fs.readdirSync(dir).some(n => n.endsWith(".tmp"))).toBe(false);
  files.close(id);
});

test("changed source, replaced working folders and one-shot authorizations fail closed", async ({ ctx }) => {
  const dir = fs.mkdtempSync(path.join(ctx.work, "ownership-"));
  const file = path.join(dir, "input.docx"), root = path.join(dir, "sessions");
  const bytes = fixture("docx");
  fs.writeFileSync(file, bytes);
  let changed = false;
  const files = new OfficeFiles(root, async () => {
    if (!changed) {
      changed = true;
      fs.writeFileSync(file, "changed during validation");
    }
    return Array.from({length:7}, (_,n) => [String(n), "old"]);
  });
  await expect(files.open(file)).rejects.toThrow(/changed during validation/);
  expect(fs.readdirSync(root)).toEqual([]);
  fs.writeFileSync(file, bytes);
  const { id } = await files.open(file);
  for (const edits of [[["0","x"],["0","x"]], [["0","x".repeat(32768)]],
    Array.from({length:7}, (_,n) => [String(n), "x".repeat(30000)])]) {
    expect(() => files.authorize(id, edits)).toThrow();
  }
  files.authorize(id, [["0","reviewed"]]);
  await expect(files.save(id, Buffer.alloc(8388609), () => null)).rejects.toThrow(/8 MiB/);
  await expect(files.save(id, bytes, () => null)).rejects.toThrow(/Review/);
  const folder = path.join(root,id);
  fs.renameSync(folder, folder + "-retained");
  fs.mkdirSync(folder);
  expect(() => files.close(id)).toThrow(/cleanup incomplete/);
  expect(fs.existsSync(folder)).toBe(true);
  expect(hash(fs.readFileSync(path.join(folder + "-retained","original.docx")))).toBe(hash(bytes));
});
