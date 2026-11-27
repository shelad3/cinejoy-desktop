const { app, BrowserWindow, Menu, session, shell, ipcMain, dialog, clipboard } = require('electron');
const path = require('path');
const settings = require('./src/settings');
const downloads = require('./src/download-manager');
const adblock = require('./src/adblock');
const updater = require('./src/updater');

const APP_URL = 'https://cinejoy.pk';
let mainWindow;
let downloadsWindow;
let settingsWindow;
let miniPlayerWindow;
let tray;

function sendAll(channel, payload) {
  BrowserWindow.getAllWindows().forEach((w) => w.webContents.send(channel, payload));
}

function createChildWindow(name, file, opts = {}) {
  const win = new BrowserWindow({
    width: opts.width || 900,
    height: opts.height || 700,
    minWidth: 500,
    minHeight: 400,
    parent: opts.parent || undefined,
    title: opts.title || name,
    autoHideMenuBar: true,
    backgroundColor: '#121218',
    webPreferences: {
      preload: path.join(__dirname, 'src', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  win.loadFile(path.join(__dirname, 'src', 'renderer', file));
  return win;
}

function openDownloadsWindow() {
  if (downloadsWindow && !downloadsWindow.isDestroyed()) { downloadsWindow.focus(); return downloadsWindow; }
  downloadsWindow = createChildWindow('Downloads', 'downloads.html', { width: 980, height: 700, title: 'Downloads - Cinejoy' });
  downloadsWindow.on('closed', () => { downloadsWindow = null; });
  return downloadsWindow;
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) { settingsWindow.focus(); return settingsWindow; }
  settingsWindow = createChildWindow('Settings', 'settings.html', { width: 920, height: 720, title: 'Settings - Cinejoy' });
  settingsWindow.on('closed', () => { settingsWindow = null; });
  return settingsWindow;
}

function createMiniPlayer() {
  if (miniPlayerWindow && !miniPlayerWindow.isDestroyed()) { miniPlayerWindow.focus(); return; }
  miniPlayerWindow = new BrowserWindow({
    width: 480, height: 270, minWidth: 320, minHeight: 180,
    alwaysOnTop: !!settings.get('miniPlayerAlwaysOnTop'),
    autoHideMenuBar: true, title: 'Cinejoy Mini Player',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  miniPlayerWindow.loadURL(APP_URL);
  miniPlayerWindow.on('closed', () => { miniPlayerWindow = null; });
}

async function clearBrowsingData() {
  const s = session.defaultSession;
  await Promise.all([
    s.clearCache().catch(() => {}),
    s.clearStorageData().catch(() => {}),
    s.clearAuthCache().catch(() => {}),
  ]);
}

function applyUserAgent() {
  const ua = settings.get('userAgent');
  const s = session.defaultSession;
  if (ua && typeof ua === 'string' && ua.trim()) s.setUserAgent(ua.trim());
  else s.setUserAgent(s.getUserAgent().replace(/Electron\/[\d.]+\s*/g, ''));
}

function applyStartup() {
  app.setLoginItemSettings({ openAtLogin: !!settings.get('launchAtStartup') });
}

function buildMenu() {
  const template = [
    {
      label: 'App',
      submenu: [
        { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: openSettingsWindow },
        { label: 'Downloads', accelerator: 'CmdOrCtrl+J', click: openDownloadsWindow },
        { type: 'separator' },
        { label: 'Check for Updates', click: () => updater.checkForUpdates({ parent: mainWindow }) },
        { label: 'Clear Browsing Data', click: async () => { await clearBrowsingData(); dialog.showMessageBox(mainWindow, { type: 'info', message: 'Browsing data cleared.' }); } },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' }, { role: 'forceReload' }, { role: 'toggleDevTools' }, { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
        { role: 'togglefullscreen' },
        { label: 'Mini Player', accelerator: 'CmdOrCtrl+M', click: createMiniPlayer },
      ],
    },
    {
      label: 'Navigate',
      submenu: [
        { label: 'Back', accelerator: 'Alt+Left', click: () => mainWindow?.webContents.canGoBack() && mainWindow.webContents.goBack() },
        { label: 'Forward', accelerator: 'Alt+Right', click: () => mainWindow?.webContents.canGoForward() && mainWindow.webContents.goForward() },
        { label: 'Home', accelerator: 'CmdOrCtrl+H', click: () => mainWindow?.loadURL(APP_URL) },
        { label: 'Open URL from Clipboard', accelerator: 'CmdOrCtrl+Shift+L', click: () => { const t = clipboard.readText().trim(); if (/^https?:\/\//i.test(t)) mainWindow?.loadURL(t); } },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600,
    autoHideMenuBar: false,
    title: 'Cinejoy',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#121218',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      partition: 'persist:cinejoy',
    },
  });

  mainWindow.loadURL(APP_URL);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(APP_URL)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.control && input.key.toLowerCase() === 'j') { event.preventDefault(); openDownloadsWindow(); }
  });
}

function registerIpc() {
  ipcMain.handle('downloads:list', () => downloads.list());
  ipcMain.handle('downloads:action', (_e, id, act) => downloads.action(id, act));
  ipcMain.handle('downloads:clear-completed', () => downloads.clearCompleted());
  ipcMain.handle('downloads:open-folder', () => shell.openPath(settings.get('downloadDirectory') || app.getPath('downloads')));
  ipcMain.handle('settings:get', () => settings.getAll());
  ipcMain.handle('settings:set', async (_e, key, value) => {
    const s = settings.set(key, value);
    if (key === 'adBlockEnabled') await adblock.setEnabled(session.defaultSession, !!value).catch(() => {});
    if (key === 'userAgent') applyUserAgent();
    if (key === 'launchAtStartup') applyStartup();
    if (key === 'miniPlayerAlwaysOnTop' && miniPlayerWindow && !miniPlayerWindow.isDestroyed()) miniPlayerWindow.setAlwaysOnTop(!!value);
    sendAll('settings:updated', s);
    return s;
  });
}

app.whenReady().then(async () => {
  settings.load();
  downloads.init(settings, (payload) => sendAll('downloads:updated', payload));
  applyUserAgent();
  applyStartup();
  await adblock.setEnabled(session.defaultSession, !!settings.get('adBlockEnabled')).catch(() => {});
  session.defaultSession.on('will-download', (event, item, webContents) => {
    downloads.handleWillDownload(event, item, webContents).catch(() => {});
  });

  registerIpc();
  buildMenu();
  createWindow();
  setTimeout(() => { updater.checkForUpdates({ silent: true, parent: mainWindow }); }, 5000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', async (e) => {
  if (settings.get('clearOnExit')) {
    e.preventDefault();
    settings.set('clearOnExit', true);
    await clearBrowsingData();
    app.exit(0);
  }
});
