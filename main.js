const { app, BrowserWindow, ipcMain, screen, globalShortcut } = require('electron');
const path = require('path');
const { exec, spawn } = require('child_process');

let mainWindow;

function checkOpencode() {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32'
      ? 'where opencode'
      : 'which opencode';
    exec(cmd, (error, stdout) => {
      if (error) {
        resolve(false);
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

function killExplorer() {
  try {
    const proc = spawn('taskkill', ['/f', '/im', 'explorer.exe'], {
      stdio: 'ignore',
      shell: false
    });
    proc.unref();
  } catch (e) {
    console.error('[OCOS] Failed to kill explorer:', e.message);
  }
}

function launchExplorer() {
  const proc = spawn('explorer.exe', [], {
    detached: true,
    stdio: 'ignore',
    shell: false
  });
  proc.unref();
}

function launchOpencode() {
  try {
    const proc = spawn('opencode', [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      shell: false
    });
    proc.unref();
    proc.on('error', () => {});
  } catch (e) {
    console.error('Failed to launch opencode:', e.message);
  }
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    fullscreen: true,
    frame: false,
    resizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      enableRemoteModule: false
    },
    show: false,
    backgroundColor: '#0a0a1a',
    icon: path.join(__dirname, 'src', 'assets', 'logo', 'icon.png')
  });

  mainWindow.setMenu(null);

  mainWindow.on('will-enter-full-screen', () => {});
  mainWindow.on('enter-full-screen', () => {});

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    killExplorer();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('blur', () => {
    if (mainWindow && mainWindow.isFullScreen()) {
      mainWindow.focus();
    }
  });
}

app.whenReady().then(async () => {
  const opencodePath = await checkOpencode();

  createWindow();

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('opencode-status', {
      installed: opencodePath !== false,
      path: opencodePath
    });
  });

  globalShortcut.register('Alt+F4', () => {
    mainWindow.webContents.send('confirm-shutdown');
  });

  globalShortcut.register('Escape', () => {
    if (mainWindow && mainWindow.isFullScreen()) {
      mainWindow.webContents.send('escape-pressed');
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  launchExplorer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.on('quit-app', () => {
  launchExplorer();
  setTimeout(() => { app.quit(); }, 500);
});

ipcMain.on('launch-opencode', () => {
  launchOpencode(true);
});

ipcMain.handle('get-screen-size', () => {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  return { width, height };
});

ipcMain.handle('get-platform', () => {
  return process.platform;
});
