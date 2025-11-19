// Minimal preload to keep the renderer sandboxed
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('appInfo', {
  platform: process.platform,
});
