const { app, BrowserWindow, ipcMain, screen, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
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

ipcMain.handle('get-drives', () => {
  if (process.platform === 'win32') {
    const drives = [];
    for (let i = 65; i <= 90; i++) {
      const letter = String.fromCharCode(i);
      try {
        const drivePath = letter + ':\\';
        fs.accessSync(drivePath, fs.constants.R_OK);
        drives.push(drivePath);
      } catch (_) {}
    }
    return drives;
  }
  return ['/'];
});

ipcMain.handle('read-directory', async (event, dirPath) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const results = await Promise.all(entries.map(async (entry) => {
      const fullPath = path.join(dirPath, entry.name);
      let stat;
      try {
        stat = await fs.promises.stat(fullPath);
      } catch (_) {
        stat = { size: 0, mtime: new Date(), isDirectory: () => entry.isDirectory() };
      }
      return {
        name: entry.name,
        isDirectory: entry.isDirectory(),
        size: stat.size,
        mtime: stat.mtime.toISOString()
      };
    }));
    results.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return { success: true, entries: results };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-path-info', async (event, targetPath) => {
  try {
    const stat = await fs.promises.stat(targetPath);
    return {
      success: true,
      info: {
        isDirectory: stat.isDirectory(),
        isFile: stat.isFile(),
        size: stat.size,
        mtime: stat.mtime.toISOString(),
        birthtime: stat.birthtime.toISOString()
      }
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('file-exists', async (event, targetPath) => {
  try {
    await fs.promises.access(targetPath, fs.constants.F_OK);
    return true;
  } catch (_) {
    return false;
  }
});

ipcMain.handle('get-home-dir', () => {
  return os.homedir();
});
