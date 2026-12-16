// DeskMii Native Windows Desktop Overlay Starter (Electron)
// Installation: npm init -y && npm i electron && npx electron DeskMii-Electron-Overlay.js

const { app, BrowserWindow, screen } = require('electron');

app.whenReady().then(() => {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Klicks gehen an echte Windows-Fenster durch, außer direkt über DeskMii-Elementen
  win.setIgnoreMouseEvents(false);
  win.loadURL('https://ais-dev-saslve3l7whpq5emutduy3-1038911292023.europe-west2.run.app/');
});
