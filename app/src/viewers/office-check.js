// Runs in a disposable sandboxed renderer. No preload, file access or editor code.
// A deliberately narrow OPC subset. Parse both ZIP directories before trusting sizes.
import { zipSync } from "fflate";
const MiB = 1024 * 1024;
const utf = new TextDecoder("utf-8", { fatal: true });
const ns = "http://schemas.openxmlformats.org/";
const rel = ns + "officeDocument/2006/relationships";
const types = {
  docx: ["word/document.xml", "wordprocessingml.document", "document"],
  xlsx: ["xl/workbook.xml", "spreadsheetml.sheet", "workbook"],
  pptx: ["ppt/presentation.xml", "presentationml.presentation", "presentation"],
};
function check(ok, reason = "Invalid Office package") {
  if (!ok) throw new Error(reason);
}
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});
function crc(bytes) {
  let c = -1;
  for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (~c) >>> 0;
}
function equal(a, b) {
  return b && a.length === b.length && a.every((byte, i) => byte === b[i]);
}
async function inflate(data, size) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const out = new Uint8Array(size);
  let used = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      check(value.length <= size - used, "Expansion exceeds declared size");
      out.set(value, used);
      used += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  check(used === size);
  return out;
}
async function unpack(bytes, budget) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const u16 = i => v.getUint16(i, true);
  const u32 = i => v.getUint32(i, true);
  const end = bytes.length - 22;
  check(end > 0 && u32(end) === 0x06054b50 && !u32(end+4) && !u16(end+20), "Invalid or encrypted ZIP");
  const count = u16(end+10);
  let p = u32(end+16);
  check(count === u16(end+8) && count && (budget.entries += count) <= 512 &&
    p + u32(end+12) === end, "ZIP directory or entry limit");
  const rows = [], seen = new Set();
  let local = 0;
  for (let i = 0; i < count; i++) {
    check(p + 46 <= end && u32(p) === 0x02014b50 && u32(p+42) === local && !u16(p+34));
    const flags = u16(p+8), method = u16(p+10), packed = u32(p+20), size = u32(p+24);
    const len = u16(p+28);
    check(!(flags & ~0x806) && [0, 8].includes(method) && !u16(p+30) && !u16(p+32) &&
      len && len <= 200 && p+46+len <= end, "Encrypted or unsupported ZIP feature");
    check(size <= 4*MiB && (budget.bytes += size) <= 16*MiB && size <= packed*150 &&
      (method === 8 || size === packed), "Archive expansion limit");
    const raw = bytes.subarray(p+46, p+46+len);
    const name = utf.decode(raw);
    check(raw.length === name.length && /^[a-z0-9_.\u005b\u005d/-]+$/i.test(name) &&
      name.split("/").every(s => s && !s.endsWith(".") && !["prototype","constructor","__proto__"].includes(s.toLowerCase())) &&
      !seen.has(name.toLowerCase()), "Unsafe or duplicate part name");
    seen.add(name.toLowerCase());
    check(u32(local) === 0x04034b50 && u16(local+26) === len && !u16(local+28) &&
      equal(bytes.subarray(local+4, local+26), bytes.subarray(p+6, p+28)) &&
      equal(raw, bytes.subarray(local+30, local+30+len)), "ZIP header mismatch");
    local += 30 + len;
    rows.push({ name, size, method, start: local, packed, checksum: u32(p+16) });
    local += packed;
    p += 46 + len;
  }
  check(local === u32(end+16) && p === end);
  const parts = new Map();
  for (const row of rows) {
    const raw = bytes.subarray(row.start, row.start + row.packed);
    const data = row.method ? await inflate(raw, row.size) : raw;
    check(crc(data) === row.checksum, "ZIP checksum failed");
    parts.set(row.name, data);
  }
  return parts;
}

function parse(bytes, budget) {
  const xml = utf.decode(bytes);
  check(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|\0|<\?xml\s+[^?]*encoding\s*=\s*["'](?!utf-8["'])/i.test(xml), "Unsafe XML declaration");
  // Bound markup before DOM construction and actual depth/attributes afterwards.
  let depth = 0;
  for (const m of xml.matchAll(/<([^<>]*)>/g)) {
    check(++budget.tags <= 200000 && m[1].length <= 65536, "XML markup limit");
    if (m[1].startsWith("/")) depth--;
    else if (!/^[!?]|\/$/.test(m[1])) depth++;
    check(depth <= 96, "XML depth limit");
  }
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  check(!doc.doctype && !doc.querySelector("parsererror"), "Malformed XML");
  const walk = (node, level) => {
    check(level <= 96 && node.attributes.length <= 256 && ++budget.nodes <= 100000, "XML complexity limit");
    check(!(node.localName === "workbookProtection" && node.attributes.length) &&
      !["documentProtection","sheetProtection","externalReference","oleObject","control","altChunk","script"].includes(node.localName),
      "Protected or active content is unsupported");
    if (["f","formula","formula1","formula2","instrText","fldSimple","definedName"].includes(node.localName)) {
      const instruction = node.textContent + " " + (node.getAttributeNS(ns+"wordprocessingml/2006/main","instr") || "");
      check(!/WEBSERVICE|HYPERLINK|DDE|INCLUDETEXT|INCLUDEPICTURE|RTD\s*\(|\||https?:|file:|\\\\/i.test(instruction),
        "External field or formula is unsupported");
    }
    for (const attr of node.attributes) {
      if (["href","src","base"].includes(attr.localName)) check(!/^(?:[a-z]+:|[\\/])/i.test(attr.value.trim()), "External resource");
    }
    for (const child of node.children) walk(child, level+1);
  };
  walk(doc.documentElement, 1);
  return doc;
}

const allowedRelations = new Set(("extended-properties custom-properties officeDocument styles settings webSettings fontTable theme customXml numbering header footer image comments customXmlProps footnotes endnotes table vmlDrawing chart drawing worksheet sharedStrings slideMaster printerSettings presProps viewProps tableStyles slide notesMaster slideLayout notesSlide package")
  .split(" ").map(kind => rel + "/" + kind));
allowedRelations.add(ns + "package/2006/relationships/metadata/core-properties");
allowedRelations.add(ns + "package/2006/relationships/metadata/thumbnail");
allowedRelations.add("http://schemas.microsoft.com/office/2007/relationships/stylesWithEffects");
function resolvePart(source, target) {
  check(target && /^[a-z0-9_./-]+$/i.test(target) && !target.startsWith("//"), "External or invalid target");
  const stack = target.startsWith("/") ? [] : source.split("/").slice(0,-1);
  for (const part of target.replace(/^\//,"").split("/")) {
    if (part === "..") check(stack.pop(), "Invalid relationship path");
    else stack.push(part);
  }
  return stack.join("/");
}

async function readPackage(bytes, format, budget = { entries:0, bytes:0, tags:0, nodes:0 }) {
  const [root, family, tag] = types[format];
  const parts = await unpack(bytes, budget);
  const docs = new Map(), links = new Map(), defaults = new Map(), overrides = new Map();
  for (const [name, data] of parts) {
    check(!/activex|vbaproject|macrosheet|externalLinks|_xmlsignatures|oleobject|connections\.xml/i.test(name), "Active content is unsupported");
    if (/\.(xml|rels|vml)$/.test(name)) docs.set(name, parse(data, budget));
    else if (name.endsWith(".png")) check(equal(data.subarray(0,8), [137,80,78,71,13,10,26,10]));
    else if (/\.jpe?g$/.test(name)) check(data[0] === 255 && data[1] === 216 && data[2] === 255);
    else if (format === "pptx" && /^ppt\/embeddings\/[\w-]+\.xlsx$/.test(name)) await readPackage(data, "xlsx", budget);
    else check(format === "pptx" && /^ppt\/printerSettings\/printerSettings\d+\.bin$/.test(name) &&
      data.length <= 65536 && data[0] === 2 && data[1] === 0, "Unsupported binary or embedded content");
  }
  const manifest = docs.get("[Content_Types].xml")?.documentElement;
  const ct = ns+"package/2006/content-types";
  check(manifest?.localName === "Types" && manifest.namespaceURI === ct, "Missing content types");
  for (const el of manifest.children) {
    const value = el.getAttribute("ContentType");
    check(el.namespaceURI === ct && value && !/macro|vba|activex|oleobject|executable|externalLink/i.test(value), "Unsupported content type");
    if (el.localName === "Default") {
      const ext = el.getAttribute("Extension")?.toLowerCase();
      check(ext && !defaults.has(ext));
      defaults.set(ext, value);
    } else {
      const path = el.getAttribute("PartName");
      check(el.localName === "Override" && path?.startsWith("/") && parts.has(path.slice(1)) && !overrides.has(path.slice(1)));
      overrides.set(path.slice(1), value);
    }
  }
  const mime = "application/vnd.openxmlformats-officedocument.";
  check(overrides.get(root) === mime+family+".main+xml" && docs.get(root)?.documentElement.localName === tag &&
    docs.get(root).documentElement.namespaceURI === ns+family.split(".")[0]+"/2006/main", "Document type mismatch");
  for (const name of parts.keys()) {
    if (name === "[Content_Types].xml") continue;
    const type = overrides.get(name) || defaults.get(name.split(".").pop());
    check(type && /^(?:application\/(?:xml|vnd\.(?:openxmlformats|ms-)[\w.+-]*)|image\/(?:png|jpeg))$/.test(type), "Unknown part type");
    if (!name.endsWith(".rels")) {
      const ext = name.split(".").pop();
      const expected = { png:"image/png", jpeg:"image/jpeg", jpg:"image/jpeg", xlsx:mime+"spreadsheetml.sheet",
        bin:mime+"presentationml.printerSettings", vml:mime+"vmlDrawing" };
      check(ext === "xml" ? (type === "application/xml" || type.endsWith("+xml")) : type === expected[ext],
        "Part content type mismatch");
      continue;
    }
    check(type === "application/vnd.openxmlformats-package.relationships+xml", "Relationship content type mismatch");
    const source = name === "_rels/.rels" ? "" : name.replace(/(^|\/)_rels\/([^/]+)\.rels$/, "$1$2");
    const tree = docs.get(name).documentElement;
    check((!source || (source !== name && parts.has(source))) && !links.has(source) &&
      tree.localName === "Relationships" && tree.namespaceURI === ns+"package/2006/relationships");
    const map = new Map();
    links.set(source, map);
    for (const r of tree.children) {
      const id = r.getAttribute("Id"), kind = r.getAttribute("Type");
      check(r.localName === "Relationship" && r.namespaceURI === tree.namespaceURI && !r.childElementCount &&
        id && !map.has(id) && (!r.hasAttribute("TargetMode") || r.getAttribute("TargetMode") === "Internal") &&
        allowedRelations.has(kind),
        "External or unsupported relationship");
      const dest = resolvePart(source, r.getAttribute("Target"));
      check(parts.has(dest), "Missing linked component");
      if (kind.endsWith("/package")) check(format === "pptx" && dest.endsWith(".xlsx"), "Unsupported embedded package");
      map.set(id, { kind, dest });
    }
  }
  const primary = [...(links.get("")?.values() || [])].filter(l => l.kind === rel+"/officeDocument");
  check(primary.length === 1 && primary[0].dest === root, "Missing Office relationship");
  // Every part must be reachable through internal relationships. Reject stray
  // payloads and disconnected cycles even when their ZIP records look valid.
  const reachable = new Set([""]);
  for (const source of reachable) {
    for (const link of links.get(source)?.values() || []) reachable.add(link.dest);
  }
  for (const name of parts.keys()) {
    if (name !== "[Content_Types].xml" && !name.endsWith(".rels")) check(reachable.has(name), "Unreferenced package part");
  }
  for (const source of links.keys()) check(reachable.has(source), "Orphaned relationship part");
  for (const [name, doc] of docs) {
    for (const el of doc.getElementsByTagName("*")) {
      for (const attr of el.attributes) {
        if (attr.namespaceURI === rel) check(links.get(name)?.has(attr.value), "Broken Office reference");
      }
    }
  }
  const mainNS = docs.get(root).documentElement.namespaceURI;
  if (format === "docx") {
    const bodies = docs.get(root).getElementsByTagNameNS(mainNS, "body");
    check(bodies.length === 1 && bodies[0].parentElement === docs.get(root).documentElement, "Missing Word body");
  } else {
    const sheet = format === "xlsx";
    const names = docs.get(root).getElementsByTagNameNS(mainNS, sheet ? "sheet" : "sldId");
    const referenced = new Set();
    check(names.length, "Missing sheet or slide");
    for (const el of names) {
      const ref = links.get(root)?.get(el.getAttributeNS(rel, "id"));
      check(ref?.kind === rel+(sheet ? "/worksheet" : "/slide") &&
        !referenced.has(ref.dest) && docs.get(ref.dest)?.documentElement.namespaceURI === mainNS &&
        overrides.get(ref.dest) === mime+(sheet ? "spreadsheetml.worksheet" : "presentationml.slide")+"+xml" &&
        docs.get(ref.dest)?.documentElement.localName === (sheet ? "worksheet" : "sld"), "Missing worksheet or slide");
      referenced.add(ref.dest);
    }
    for (const name of parts.keys()) {
      if ((sheet ? /^xl\/worksheets\/sheet\d+\.xml$/ : /^ppt\/slides\/slide\d+\.xml$/).test(name)) {
        check(referenced.has(name), "Unexpected worksheet or slide");
      }
    }
  }
  return { parts, docs };
}

// Rebuild the authorized XML from the original, never from editor-supplied markup.
function catalog(pkg, format) {
  const fields = new Map();
  const [pattern, family] = {
    docx: [/^word\/document\.xml$/, "wordprocessingml"],
    pptx: [/^ppt\/slides\/slide[1-9]\d*\.xml$/, "drawingml"],
    xlsx: [/^xl\/worksheets\/sheet[1-9]\d*\.xml$/, "spreadsheetml"],
  }[format];
  const namespace = ns+family+"/2006/main";
  for (const [part, doc] of pkg.docs) {
    if (!pattern.test(part)) continue;
    let ordinal = 0;
    for (const t of doc.getElementsByTagNameNS(namespace, "t")) {
      const key = part+"#"+ordinal++;
      const p = t.parentElement;
      if (p?.namespaceURI !== namespace || t.childElementCount || /[\r\n]/.test(t.textContent)) continue;
      if (format === "xlsx") {
        const cell = p.parentElement;
        if (p.localName !== "is" || cell?.localName !== "c" || cell.namespaceURI !== namespace ||
          cell.getAttribute("t") !== "inlineStr" || cell.getElementsByTagNameNS(namespace, "f").length) continue;
      } else if (p.localName !== "r") continue;
      check(t.textContent.length <= 32767, "Text field too long");
      fields.set(key, { part, t });
      check(fields.size <= 2000, "Too many text fields");
    }
  }
  check(fields.size, "No supported text fields");
  return fields;
}
function decode(s) {
  check(typeof s === "string" && s.length <= Math.ceil(8 * MiB / 3) * 4, "Package size limit");
  const data = Uint8Array.fromBase64(s);
  check(data.length && data.length <= 8 * MiB, "Package size limit");
  return data;
}
window.validateOffice = async ({ source, format, edits, candidate }) => {
  try {
    const before = await readPackage(decode(source), format);
    const fields = catalog(before, format);
    if (candidate === undefined && edits === undefined) {
      return { ok: true, fields: Array.from(fields, ([key, field]) => [key, field.t.textContent]) };
    }
    const output = decode(candidate);
    const after = await readPackage(output, format);
    const reopened = catalog(after, format);
    check(before.parts.size === after.parts.size && fields.size === reopened.size, "Package structure changed");
    const dirty = new Set();
    for (const [key, value] of edits) {
      const field = fields.get(key);
      check(field && reopened.get(key)?.t.textContent === value, "Edited text did not reopen");
      field.t.textContent = value;
      if (format !== "pptx") field.t.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
      dirty.add(field.part);
    }
    const authorized = Object.create(null);
    for (const [name, original] of before.parts) {
      const expected = dirty.has(name)
        ? new TextEncoder().encode(new XMLSerializer().serializeToString(before.docs.get(name))) : original;
      check(equal(expected, after.parts.get(name)), "Unexpected change to document content");
      authorized[name] = expected;
    }
    // Reject hidden ZIP metadata or alternate encodings even when expanded parts match.
    check(equal(zipSync(authorized, { mtime: new Date(2000, 0, 1) }), output), "Unexpected ZIP metadata");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.constructor === Error ? error.message : "Cannot parse this Office package" };
  }
};
