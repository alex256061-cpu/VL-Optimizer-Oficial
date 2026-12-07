// preload-crosshair.js — ponte mínima da janela da mira.
// A janela transparente só precisa receber desenho; não deve ter acesso aos
// canais de login, plano, PowerShell ou arquivos do app.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  on(channel, cb) {
    if (channel === 'crosshair-update' && typeof cb === 'function') {
      ipcRenderer.on(channel, (e, ...a) => cb(...a));
    }
  },
});
