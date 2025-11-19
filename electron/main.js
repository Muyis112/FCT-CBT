const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const http = require('http');

let serverProcess;
const PORT = process.env.PORT || 3210;
const HOST = process.env.HOST || 'localhost';

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadURL(`http://${HOST}:${PORT}/`);
}

function startServer() {
  const cwd = app.isPackaged ? process.resourcesPath : process.cwd();
  const standaloneEntry = app.isPackaged
    ? path.join(process.resourcesPath, '.next', 'standalone', 'server.js')
    : path.join(process.cwd(), '.next', 'standalone', 'server.js');

  if (fs.existsSync(standaloneEntry)) {
    serverProcess = spawn(process.execPath, [standaloneEntry], {
      cwd,
      env: { ...process.env, PORT: String(PORT), HOST },
      stdio: 'inherit',
    });
  } else {
    const nextCli = app.isPackaged
      ? path.join(process.resourcesPath, 'node_modules', 'next', 'dist', 'bin', 'next')
      : path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');

    serverProcess = spawn(process.execPath, [nextCli, 'start', '-H', HOST, '-p', String(PORT)], {
      cwd,
      env: { ...process.env, PORT: String(PORT), HOST },
      stdio: 'inherit',
    });
  }

  serverProcess.on('exit', (code) => {
    console.log('[next] server exited:', code);
  });
}

function waitForServer(url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const attempt = () => {
      try {
        const req = http.get(url, (res) => {
          try { res.destroy(); } catch (_) {}
          resolve(true);
        });
        req.on('error', () => {
          if (Date.now() - start > timeoutMs) return reject(new Error('Server not responding'));
          setTimeout(attempt, 300);
        });
      } catch {
        if (Date.now() - start > timeoutMs) return reject(new Error('Server not responding'));
        setTimeout(attempt, 300);
      }
    };
    attempt();
  });
}

app.on('ready', async () => {
  const url = `http://${HOST}:${PORT}/`;
  const alreadyUp = await waitForServer(url, 3000).then(() => true).catch(() => false);
  if (!alreadyUp) {
    startServer();
    await waitForServer(url).catch(() => {});
  }
  createWindow();
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    try { serverProcess.kill(); } catch (_) {}
  }
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
