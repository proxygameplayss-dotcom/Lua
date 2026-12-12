'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const on = (channel) => (cb) => {
  const handler = (_e, payload) => cb(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};

contextBridge.exposeInMainWorld('lua', {
  getInfo: () => ipcRenderer.invoke('app:info'),
  getLibrary: () => ipcRenderer.invoke('library:get'),
  scan: () => ipcRenderer.invoke('library:scan'),
  launch: (id) => ipcRenderer.invoke('game:launch', id),
  openFolder: (id) => ipcRenderer.invoke('game:openFolder', id),
  openStorePage: (id) => ipcRenderer.invoke('game:openStorePage', id),
  setFlag: (id, patch) => ipcRenderer.invoke('game:setFlag', id, patch),
  openDrive: (driveId) => ipcRenderer.invoke('drive:open', driveId),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  checkUpdates: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openReleases: () => ipcRenderer.invoke('app:openReleases'),
  copyDiagnostics: () => ipcRenderer.invoke('app:copyDiagnostics'),
  getWhatsNew: (force) => ipcRenderer.invoke('app:whatsNew', Boolean(force)),
  onLibrary: on('library:updated'),
  onScanState: on('scan:state'),
  onUpdate: on('update:status'),
  onDrivesChanged: on('drives:changed'),
});
