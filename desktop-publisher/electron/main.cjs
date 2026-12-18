const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

let mainWindow = null;

function getStateFile() {
  return path.join(app.getPath("userData"), "studio-state.json");
}

function readState() {
  const fp = getStateFile();
  if (!fs.existsSync(fp)) return null;
  try {
    return JSON.parse(fs.readFileSync(fp, "utf8"));
  } catch {
    return null;
  }
}

function writeState(state) {
  const fp = getStateFile();
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  return true;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#020617",
    title: "Site Publisher Studio",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || "http://localhost:5173";
  const distIndex = path.join(__dirname, "..", "dist", "index.html");

  if (!app.isPackaged && fs.existsSync(distIndex) === false) {
    mainWindow.loadURL(devUrl);
  } else if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(distIndex);
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("state:load", () => readState());
ipcMain.handle("state:save", (_event, state) => writeState(state));
ipcMain.handle("shell:openExternal", (_event, url) => shell.openExternal(url));

// Zero-CORS HTTP proxy for calling any site domain, FastGPT, or AI API
ipcMain.handle("http:request", async (_event, options) => {
  const { url, method = "GET", headers = {}, body, timeoutMs = 60000 } = options;
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // non-JSON response
    }
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      text,
      json,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      statusText: "Network Error",
      text: error instanceof Error ? error.message : String(error),
      json: { error: error instanceof Error ? error.message : String(error) },
    };
  }
});
