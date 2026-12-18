const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAPI", {
  loadState: () => ipcRenderer.invoke("state:load"),
  saveState: (state) => ipcRenderer.invoke("state:save", state),
  httpRequest: (options) => ipcRenderer.invoke("http:request", options),
  fetchBase64: (url) => ipcRenderer.invoke("http:fetchBase64", url),
  openExternal: (url) => ipcRenderer.invoke("shell:openExternal", url),
});
