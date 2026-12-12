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
  getVideo: (id) => ipcRenderer.invoke('game:video', id),
  getRunning: () => ipcRenderer.invoke('game:running'),
  openDrive: (driveId) => ipcRenderer.invoke('drive:open', driveId),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  setChrome: (c) => ipcRenderer.invoke('window:setChrome', c),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  getDisplays: () => ipcRenderer.invoke('display:list'),
  identifyDisplays: () => ipcRenderer.invoke('display:identify'),
  getHardware: (force) => ipcRenderer.invoke('system:hardware', Boolean(force)),
  getProfile: () => ipcRenderer.invoke('profile:get'),
  setProfile: (patch) => ipcRenderer.invoke('profile:set', patch),
  pickAvatar: () => ipcRenderer.invoke('profile:pickAvatar'),
  removeAvatar: () => ipcRenderer.invoke('profile:removeAvatar'),
  pickSound: () => ipcRenderer.invoke('sound:pick'),
  readSound: (name) => ipcRenderer.invoke('sound:read', name),
  checkUpdates: () => ipcRenderer.invoke('update:check'),
  getUpdateState: () => ipcRenderer.invoke('update:state'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openReleases: () => ipcRenderer.invoke('app:openReleases'),
  copyDiagnostics: () => ipcRenderer.invoke('app:copyDiagnostics'),
  getWhatsNew: (force) => ipcRenderer.invoke('app:whatsNew', Boolean(force)),
  onLibrary: on('library:updated'),
  onScanState: on('scan:state'),
  onUpdate: on('update:status'),
  onDrivesChanged: on('drives:changed'),
  onDisplays: on('displays:changed'),
  onRunning: on('game:running'),
  onWindowState: on('window:state'),
  onWindowFocus: on('window:focus'),
  onSettingsChanged: on('settings:changed'),
});
