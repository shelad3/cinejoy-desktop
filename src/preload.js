const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cinejoy', {
  getDownloads: () => ipcRenderer.invoke('downloads:list'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  downloadAction: (id, action) => ipcRenderer.invoke('downloads:action', id, action),
  clearCompleted: () => ipcRenderer.invoke('downloads:clear-completed'),
  openDownloadsFolder: () => ipcRenderer.invoke('downloads:open-folder'),
  onDownloadsUpdated: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('downloads:updated', handler);
    return () => ipcRenderer.removeListener('downloads:updated', handler);
  },
  onSettingsUpdated: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('settings:updated', handler);
    return () => ipcRenderer.removeListener('settings:updated', handler);
  },
});
