const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAPI", {
  loadState: () => ipcRenderer.invoke("state:load"),
  saveState: (state) => ipcRenderer.invoke("state:save", state),
  httpRequest: (options) => ipcRenderer.invoke("http:request", options),
  openExternal: (url) => ipcRenderer.invoke("shell:openExternal", url),
});
