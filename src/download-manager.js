const { app, BrowserWindow, dialog, shell, Notification } = require('electron');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const downloads = new Map();
let settingsRef;
let sender;

function init(settings, sendFn) {
  settingsRef = settings;
  sender = sendFn;
}

function emit() { if (sender) sender(list()); }

function list() {
  return Array.from(downloads.values()).map((d) => ({
    id: d.id,
    url: d.url,
    filename: d.filename,
    path: d.path,
    state: d.state,
    received: d.received,
    total: d.total,
    speed: d.speed,
    paused: d.paused,
    canResume: d.canResume,
    error: d.error,
    startedAt: d.startedAt,
    via: d.via || 'native',
  })).sort((a, b) => b.startedAt - a.startedAt);
}

function safeName(name) {
  return (name || 'download').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
}

function checkAbdm(port) {
  return new Promise((resolve) => {
    const req = http.get({ hostname: '127.0.0.1', port, path: '/queues', timeout: 700 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function sendToAbdm(port, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request({
      hostname: '127.0.0.1', port, path: '/add', method: 'POST', timeout: 1500,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => (res.statusCode >= 200 && res.statusCode < 300 ? resolve(data) : reject(new Error(data || String(res.statusCode)))));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.write(body);
    req.end();
  });
}

async function maybeHandOffToAbdm(item, webContents) {
  if (!settingsRef.get('sendToAbdm')) return false;
  const port = Number(settingsRef.get('abdmPort')) || 15151;
  const available = await checkAbdm(port);
  if (!available) return false;
    const link = item.getURL();
    const headers = {};
    try { const ref = webContents.getURL(); if (ref) headers.Referer = ref; } catch (_) {}
    const ua = webContents.session.getUserAgent();
    if (ua) headers['User-Agent'] = ua;
    try {
      await sendToAbdm(port, [{ link, headers, downloadPage: webContents.getURL() || '' }]);
    const id = crypto.randomUUID();
    downloads.set(id, {
      id, url: link, filename: item.getFilename() || path.basename(link) || 'download',
      path: '', state: 'sent-to-abdm', received: 0, total: item.getTotalBytes() || 0,
      speed: 0, paused: false, canResume: false, error: '', startedAt: Date.now(), via: 'abdm', _item: null,
    });
    item.cancel();
    emit();
    return true;
  } catch (_) {
    return false;
  }
}

function attachItem(id, item) {
  const d = downloads.get(id);
  if (!d) return;
  d._item = item;
  d.canResume = item.canResume();
  d.path = item.getSavePath();
  let lastReceived = item.getReceivedBytes();
  let lastTime = Date.now();

  item.on('updated', (_e, state) => {
    const now = Date.now();
    const received = item.getReceivedBytes();
    const dt = Math.max(1, now - lastTime) / 1000;
    d.speed = (received - lastReceived) / dt;
    lastReceived = received;
    lastTime = now;
    d.received = received;
    d.total = item.getTotalBytes();
    d.paused = item.isPaused();
    d.canResume = item.canResume();
    d.path = item.getSavePath() || d.path;
    d.filename = item.getFilename() || d.filename;
    if (state === 'interrupted') d.state = d.paused ? 'paused' : 'interrupted';
    else if (d.paused) d.state = 'paused';
    else d.state = 'progressing';
    emit();
  });

  item.once('done', (_e, state) => {
    d.received = item.getReceivedBytes();
    d.total = item.getTotalBytes();
    d.speed = 0;
    d.paused = false;
    d.canResume = false;
    d.path = item.getSavePath() || d.path;
    d.filename = item.getFilename() || d.filename;
    d._item = null;
    d.state = state === 'completed' ? 'completed' : state === 'cancelled' ? 'cancelled' : 'interrupted';
    emit();
    if (d.state === 'completed' && Notification.isSupported()) {
      new Notification({ title: 'Download complete', body: d.filename }).show();
    }
  });
}

async function handleWillDownload(event, item, webContents) {
  const handed = await maybeHandOffToAbdm(item, webContents).catch(() => false);
  if (handed) return;

  const id = crypto.randomUUID();
  const suggested = safeName(item.getFilename() || 'download');
  const dir = settingsRef.get('downloadDirectory') || app.getPath('downloads');
  if (settingsRef.get('alwaysAskDownloadLocation')) {
    const win = BrowserWindow.fromWebContents(webContents);
    const { canceled, filePath } = await dialog.showSaveDialog(win, { defaultPath: path.join(dir, suggested) });
    if (canceled || !filePath) { item.cancel(); return; }
    item.setSavePath(filePath);
  } else {
    item.setSavePath(path.join(dir, suggested));
  }

  downloads.set(id, {
    id, url: item.getURL(), filename: suggested, path: item.getSavePath(),
    state: 'progressing', received: 0, total: item.getTotalBytes(), speed: 0,
    paused: false, canResume: item.canResume(), error: '', startedAt: Date.now(), via: 'native', _item: item,
  });
  attachItem(id, item);
  emit();
}

function action(id, act) {
  const d = downloads.get(id);
  if (!d) return list();
  const item = d._item;
  if (act === 'pause' && item && !item.isPaused()) item.pause();
  if (act === 'resume' && item && item.isPaused() && item.canResume()) item.resume();
  if (act === 'cancel' && item) item.cancel();
  if (act === 'open' && d.path && fs.existsSync(d.path)) shell.openPath(d.path);
  if (act === 'show' && d.path) shell.showItemInFolder(d.path);
  if (act === 'retry' && d.url) {
    const wc = BrowserWindow.getAllWindows()[0]?.webContents;
    if (wc) wc.downloadURL(d.url);
  }
  emit();
  return list();
}

function clearCompleted() {
  for (const [id, d] of downloads) {
    if (['completed', 'cancelled', 'interrupted', 'sent-to-abdm'].includes(d.state)) downloads.delete(id);
  }
  emit();
  return list();
}

module.exports = { init, list, handleWillDownload, action, clearCompleted };
