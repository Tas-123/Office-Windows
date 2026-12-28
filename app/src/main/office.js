"use strict";
const { BrowserWindow, dialog, session } = require("electron");
const path = require("node:path");
const { OfficeFiles } = require("./office-files.js");

// No preload, document URL, Node bridge or shared shell session. Only two static resources.
function validator(origin) {
  const isolated = session.fromPartition("office-check", { cache: false });
  const page = origin + "/viewers/office-check.html";
  const script = origin + "/viewers/dist/office-check.js";
  isolated.webRequest.onBeforeRequest((details, done) => done({ cancel:
    !(details.method === "GET" && ((details.resourceType === "mainFrame" && details.url === page) ||
      (details.resourceType === "script" && details.url === script))) }));
  isolated.setPermissionCheckHandler(() => false);
  isolated.setPermissionRequestHandler((_wc, _name, reply) => reply(false));
  isolated.on("will-download", event => event.preventDefault());
  return async (source, format, edits, candidate) => {
    const win = new BrowserWindow({ show: false, webPreferences: {
      session: isolated, sandbox: true, contextIsolation: true, nodeIntegration: false,
      webviewTag: false, spellcheck: false, backgroundThrottling: false,
    } });
    const wc = win.webContents;
    wc.on("will-navigate", event => event.preventDefault());
    const args = { source: source.toString("base64"), format, edits, candidate: candidate?.toString("base64") };
    let timer;
    try {
      const run = async () => {
        await win.loadURL(page);
        if (!await wc.executeJavaScript("typeof window.validateOffice === 'function'")) {
          throw new Error("Office verifier unavailable. Rebuild the viewer bundles and reopen the document.");
        }
        // JSON data only. Never interpolate paths or execute document code.
        return wc.executeJavaScript("window.validateOffice(" + JSON.stringify(args) + ")");
      };
      const result = await Promise.race([run(), new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Office verification timed out.")), 12000);
      })]);
      if (result?.ok !== true) throw new Error(result?.error || "Invalid Office document.");
      return result.fields;
    } finally {
      clearTimeout(timer);
      if (!win.isDestroyed()) win.destroy();
    }
  };
}

function registerOffice(handle, origin, userData, windowForDialog) {
  const files = new OfficeFiles(path.join(userData, "office-work"), validator(origin));
  let busy = false;
  const action = (name, fn) => handle("office-" + name, async (...args) => {
    if (busy) return { error: "An Office operation is already running." };
    busy = true;
    try {
      return await fn(...args) || { ok: true };
    } catch (err) {
      const errors = {
        EACCES: "Access denied. Check file permissions.", EPERM: "Permission denied or unsupported destination.",
        EBUSY: "File is locked. Close it in other applications.", ENOENT: "File or folder is missing.",
        ENOSPC: "Insufficient disk space.", EEXIST: "Choose a new filename.", ENOTSUP: "Choose a local NTFS folder.",
      };
      return { error: err.code ? errors[err.code] || "Office file operation failed." : err.message.slice(0,400) };
    } finally {
      busy = false;
    }
  });
  action("open", async () => {
    if (files.sessions.size) throw new Error("Close the current Office document first.");
    const result = await dialog.showOpenDialog(windowForDialog(), {
      title: "Open Office Document · Experimental", properties: ["openFile"],
      filters: [{ name: "Office documents", extensions: ["docx","xlsx","pptx"] }],
    });
    if (result.canceled || result.filePaths.length !== 1) return { canceled: true };
    return files.open(result.filePaths[0]);
  });
  action("authorize", (id, edits) => files.authorize(id, edits));
  action("save", (id, bytes) => files.save(id, bytes, async (defaultPath, ext) => {
    const result = await dialog.showSaveDialog(windowForDialog(), {
      title: "Save verified copy under a new name", defaultPath,
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    return result.canceled ? null : result.filePath;
  }));
  action("close", id => files.close(id));
  return {
    abandoned: files.abandoned,
    cleanup() {
      for (const id of files.sessions.keys()) {
        try { files.close(id); } catch { console.warn("An Office working copy remains for review."); }
      }
    },
  };
}
module.exports = { registerOffice };
