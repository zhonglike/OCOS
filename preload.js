const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ocosAPI', {
  onOpencodeStatus: (callback) => {
    ipcRenderer.on('opencode-status', (event, data) => callback(data));
  },
  onConfirmShutdown: (callback) => {
    ipcRenderer.on('confirm-shutdown', () => callback());
  },
  onEscapePressed: (callback) => {
    ipcRenderer.on('escape-pressed', () => callback());
  },
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  quitApp: () => ipcRenderer.send('quit-app'),
  launchOpencode: () => ipcRenderer.send('launch-opencode'),
  getScreenSize: () => ipcRenderer.invoke('get-screen-size'),
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  getDrives: () => ipcRenderer.invoke('get-drives'),
  readDirectory: (dirPath) => ipcRenderer.invoke('read-directory', dirPath),
  getPathInfo: (targetPath) => ipcRenderer.invoke('get-path-info', targetPath),
  fileExists: (targetPath) => ipcRenderer.invoke('file-exists', targetPath),
  getHomeDir: () => ipcRenderer.invoke('get-home-dir')
});
