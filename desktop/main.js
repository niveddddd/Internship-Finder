const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow = null;
let backendProcess = null;
const BACKEND_PORT = 8000;
const HEALTH_URL = `http://127.0.0.1:${BACKEND_PORT}/api/health`;

function checkBackendReady(retries = 30, interval = 500) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      http
        .get(HEALTH_URL, (res) => {
          if (res.statusCode === 200) {
            resolve(true);
          } else if (attempts >= retries) {
            reject(new Error(`Backend health check failed with status ${res.statusCode}`));
          } else {
            setTimeout(check, interval);
          }
        })
        .on('error', () => {
          if (attempts >= retries) {
            reject(new Error('Backend server failed to start within timeout.'));
          } else {
            setTimeout(check, interval);
          }
        });
    };
    check();
  });
}

function startBackend() {
  const rootDir = path.resolve(__dirname, '..');
  const pythonExe = path.join(rootDir, 'backend', 'venv', 'Scripts', 'python.exe');
  const backendDir = path.join(rootDir, 'backend');

  console.log(`Starting YC AI backend with: ${pythonExe}`);
  backendProcess = spawn(
    pythonExe,
    [
      '-m',
      'uvicorn',
      'app.main:app',
      '--app-dir',
      backendDir,
      '--host',
      '127.0.0.1',
      '--port',
      String(BACKEND_PORT),
    ],
    {
      cwd: rootDir,
      stdio: 'pipe',
      windowsHide: true,
    }
  );

  backendProcess.stdout.on('data', (data) => {
    console.log(`[Backend]: ${data}`);
  });

  backendProcess.stderr.on('data', (data) => {
    console.error(`[Backend ERR]: ${data}`);
  });

  backendProcess.on('close', (code) => {
    console.log(`Backend process exited with code ${code}`);
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'YC AI — Intelligent Internship Finder & Multi-Person Application Platform',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#020617',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Remove default menu for a clean modern app look
  mainWindow.setMenuBarVisibility(false);

  try {
    await checkBackendReady();
    mainWindow.loadURL(`http://127.0.0.1:${BACKEND_PORT}`);
  } catch (err) {
    console.error('Failed to connect to backend:', err);
    dialog.showErrorBox(
      'YC AI Startup Error',
      'Could not connect to local backend service. Please check your Python virtual environment.'
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  // Check if backend is already running (e.g. during dev), otherwise spawn it
  http
    .get(HEALTH_URL, () => {
      console.log('Existing backend instance detected on port 8000.');
      createWindow();
    })
    .on('error', () => {
      console.log('No backend running. Spawning backend process...');
      startBackend();
      createWindow();
    });
});

app.on('window-all-closed', () => {
  if (backendProcess) {
    console.log('Terminating backend process...');
    backendProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (backendProcess) {
    try {
      backendProcess.kill();
    } catch {
      // ignore
    }
  }
});
