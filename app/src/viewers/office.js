// Development-only Windows editor. The shell owns the review and Save As controls.
import { unzipSync, zipSync } from "fflate";
import { connect, el, post } from "./common.js";

const schema = "http://schemas.openxmlformats.org/";
const formats = new Map([
  ["docx", [/^word\/document\.xml$/, "wordprocessingml", "Word"]],
  ["xlsx", [/^xl\/worksheets\/sheet[1-9]\d*\.xml$/, "spreadsheetml", "Sheet"]],
  ["pptx", [/^ppt\/slides\/slide[1-9]\d*\.xml$/, "drawingml", "Slide"]],
]);
const limit = 16 * 1024 * 1024;
const main = document.querySelector("main");
const status = document.querySelector("output");
const button = document.querySelector("button");
const reject = () => { throw new Error("Unsupported or invalid Office package"); };

function editor(bytes, format, token) {
  if (!formats.has(format) || !(bytes instanceof Uint8Array) || bytes.length > 8 * 1024 * 1024) reject();
  const [pattern, family, label] = formats.get(format);
  const seen = new Set();
  let total = 0;
  const parts = unzipSync(bytes, {
    filter({ name, originalSize }) {
      const key = name.toLowerCase();
      if (seen.has(key) || seen.size >= 512 || originalSize > 4 * 1024 * 1024 || (total += originalSize) > limit ||
          /(^\/|\\|:|(^|\/)\.{1,2}(\/|$)|vbaproject|_xmlsignatures|activex|__proto__)/i.test(name)) reject();
      seen.add(key);
      return true;
    },
  });
  if (!parts["[Content_Types].xml"] || !parts["_rels/.rels"]) reject();
  const fields = [];
  const fragment = document.createDocumentFragment();
  const ns = schema + family + "/2006/main";
  for (const name of Object.keys(parts).filter(n => pattern.test(n)).sort((a,b) => a.localeCompare(b, "en", { numeric: true }))) {
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(parts[name]);
    if (/<!DOCTYPE|<\?xml-stylesheet/i.test(xml)) reject();
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror") || doc.getElementsByTagNameNS(ns, "sheetProtection").length) reject();
    const page = name.match(/\d+/)?.[0] || "";
    let index = 0, ordinal = 0;
    for (const node of doc.getElementsByTagNameNS(ns, "t")) {
      const key = name + "#" + ordinal++;
      const parent = node.parentElement;
      if (!parent || parent.namespaceURI !== ns || node.childElementCount) continue;
      let address;
      if (format === "xlsx") {
        const cell = parent.parentElement;
        if (parent.localName !== "is" || cell?.localName !== "c" || cell.namespaceURI !== ns || cell.getAttribute("t") !== "inlineStr" ||
            cell.getElementsByTagNameNS(ns, "f").length) continue;
        address = cell.getAttribute("r");
      } else if (parent.localName !== "r") continue;
      if (fields.length >= 2000) reject();
      const input = el("input", { dir: "auto", maxlength: "32767", autocomplete: "off" });
      input.value = node.textContent;
      if (input.value !== node.textContent) continue;
      fragment.append(el("label", {}, [label + " " + page + " · " + (address || ++index), input]));
      if (token) input.addEventListener("input", () => post({ type: "office-edit", token, key, value: input.value }));
      fields.push({ input, node, name, doc, original: input.value, space: node.getAttribute("xml:space") });
    }
  }
  if (!fields.length) reject();
  main.replaceChildren(fragment);
  status.value = fields.length + " editable text runs · in memory only";
  return () => {
    const changed = new Map();
    for (const { input, node, name, doc, original, space } of fields) {
      if (/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(input.value) || !input.value.isWellFormed()) reject();
      if (input.value !== node.textContent) node.textContent = input.value;
      if (input.value === original && format !== "pptx") {
        if (space === null) node.removeAttribute("xml:space");
        else node.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", space);
      }
      if (original !== input.value) {
        if (format !== "pptx") node.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
        changed.set(name, doc);
      }
    }
    if (!changed.size) return bytes.slice();
    const copy = { ...parts };
    for (const [name, doc] of changed) copy[name] = new TextEncoder().encode(new XMLSerializer().serializeToString(doc));
    return zipSync(copy, { mtime: new Date(2000, 0, 1) });
  };
}

let active;
connect({
  "office-prepare"({ token }) {
    if (active && token === active) button.click();
  },
  "office-open"({ bytes, format, token }) {
    if (active) return;
    active = token;
    button.hidden = Boolean(token);
    button.disabled = true;
    button.onclick = null;
    main.replaceChildren();
    status.value = "Cannot edit this package";
    const prepare = editor(bytes, format, token);
    button.disabled = false;
    button.onclick = () => {
      try {
        const candidate = prepare();
        if (candidate.length > 8 * 1024 * 1024) reject();
        post({ type: "office-candidate", token, bytes: candidate }, [candidate.buffer]);
        status.value = "Copy prepared in memory";
      } catch {
        post({ type: "office-failed", token });
        status.value = "Copy failed. Check the edited text.";
      }
    };
    if (token) post({ type: "office-loaded", token });
  },
});
