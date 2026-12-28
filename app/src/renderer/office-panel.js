"use strict";
// The shell holds the session capability and review list. Neither is returned by the editor.
const officePanel = (() => {
  const byId = id => document.getElementById("office-" + id);
  const api = window.localstudio.office;
  const panel = byId("panel"), review = byId("review"), save = byId("save");
  let session, frame, token, original, pending, lastSaved, busy, timer;
  const edits = new Map();
  const revision = () => JSON.stringify([...edits].sort(([a], [b]) => a.localeCompare(b)));
  const dirty = () => edits.size > 0 && revision() !== lastSaved;
  function render(message) {
    byId("status").textContent = message;
    byId("close").disabled = busy;
    byId("title").textContent = session ? session.name + " · " + session.format.toUpperCase() +
      (dirty() ? " · Unsaved" : "") : "";
    save.disabled = busy || !session || !edits.size || !review.hidden;
  }
  function finish(message) {
    clearTimeout(timer);
    pending = null;
    busy = false;
    review.hidden = true;
    if (frame) frame.inert = false;
    render(message);
  }
  async function close() {
    if (!panel.open) return true;
    if (busy) return false;
    if (session && dirty() && await window.localstudio.confirm({
      message: "Discard unsaved Office changes?", buttons: ["Keep editing", "Discard"], cancelId: 0,
    }) !== 1) return false;
    busy = true;
    const result = session && await api.close(session.id);
    frame?.remove();
    session = frame = original = token = null;
    edits.clear();
    byId("changes").replaceChildren();
    finish(result?.error || "");
    if (result?.error) return false;
    panel.close();
    return true;
  }
  async function open() {
    if (panel.open) return;
    panel.showModal();
    busy = true;
    lastSaved = "[]";
    render("Select a file · Validating the package and preparing a private working copy…");
    const data = await api.open();
    if (data.canceled) { finish(""); panel.close(); return; }
    if (data.error) return finish(data.error);
    session = { id: data.id, format: data.format, name: data.name };
    original = new Map(data.fields);
    token = crypto.randomUUID();
    frame = document.createElement("iframe");
    frame.title = "Office text fields";
    frame.sandbox = "allow-scripts";
    frame.src = "/viewers/office.html";
    pending = data.bytes;
    panel.append(frame);
    timer = setTimeout(() => finish("Editor did not load. Close and try again."), 12000);
  }
  window.addEventListener("message", async event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== "null") return;
    const m = event.data;
    if (m?.type === "ready" && pending instanceof Uint8Array) {
      frame.contentWindow.postMessage({ type: "office-open", bytes: pending, format: session.format, token }, "*");
      pending = "loading";
      return;
    }
    if (pending === "loading" && m?.type === "failed") return finish("Unsupported Office content. Close this document.");
    if (m?.token !== token) return;
    if (pending === "loading" && m.type === "office-loaded") return finish("Edit existing text. The original stays unchanged.");
    if (!busy && review.hidden && m.type === "office-edit" && original.has(m.key) &&
        typeof m.value === "string" && m.value.length <= 32767) {
      if (original.get(m.key) === m.value) edits.delete(m.key);
      else edits.set(m.key, m.value);
      render(dirty() ? "Unsaved changes · Save As creates a new file." : "No unsaved changes.");
    }
    if (pending !== "candidate") return;
    if (m.type === "office-failed") return finish("Could not prepare a copy.");
    if (m.type !== "office-candidate") return;
    clearTimeout(timer);
    pending = "verifying";
    if (!(m.bytes instanceof Uint8Array) || m.bytes.length > 8388608) return finish("Invalid or oversized copy.");
    render("Checking edits, reopening the copy and verifying Save As…");
    const result = await api.save(session.id, m.bytes);
    if (result.saved) lastSaved = revision();
    finish(result.error || (result.canceled ? "Save canceled." :
      result.saved ? "Verified new copy: " + result.saved : "Save could not be verified."));
  });
  save.onclick = () => {
    if (busy || !edits.size) return;
    const list = byId("changes");
    list.replaceChildren();
    for (const [key, text] of edits) {
      const row = document.createElement("p");
      for (const value of [key, original.get(key), " → ", text]) {
        const item = document.createElement("bdi");
        item.textContent = value;
        row.append(item, " ");
      }
      list.append(row);
    }
    review.hidden = false;
    frame.inert = true;
    render("Confirm these edits before choosing a new filename.");
  };
  byId("confirm").onclick = async () => {
    if (busy || review.hidden) return;
    busy = true;
    review.hidden = true;
    render("Preparing copy…");
    const result = await api.authorize(session.id, [...edits]);
    if (result.error) return finish(result.error);
    pending = "candidate";
    timer = setTimeout(() => finish("Copy preparation timed out."), 12000);
    frame.contentWindow.postMessage({ type: "office-prepare", token }, "*");
  };
  byId("cancel").onclick = () => finish("Save canceled.");
  byId("close").onclick = close;
  panel.oncancel = event => {
    event.preventDefault();
    if (!review.hidden) byId("cancel").click();
    else close();
  };
  return {
    enable(count) {
      byId("open").hidden = false;
      byId("open").onclick = open;
      if (count) byId("open").after(" Unclosed Office working folders retained: " + count);
    },
    close, active: () => panel.open,
    command(name) {
      if (name === "close-tab") close();
      if (name === "save-as" || name === "save") save.click();
    },
  };
})();
