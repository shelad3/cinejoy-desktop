const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const defaults = {
  adBlockEnabled: true,
  sendToAbdm: true,
  abdmPort: 15151,
  alwaysAskDownloadLocation: false,
  downloadDirectory: '',
  blockTrackers: true,
  clearOnExit: false,
  launchAtStartup: false,
  miniPlayerAlwaysOnTop: true,
  userAgent: '',
};

let file = '';
let data = { ...defaults };

function load() {
  file = path.join(app.getPath('userData'), 'settings.json');
  try {
    if (fs.existsSync(file)) data = { ...defaults, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (_) {
    data = { ...defaults };
  }
  if (!data.downloadDirectory) data.downloadDirectory = app.getPath('downloads');
  return data;
}

function save() {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2)); } catch (_) {}
}

function getAll() { return { ...data }; }
function get(key) { return data[key]; }
function set(key, value) {
  if (!(key in defaults)) return data;
  data[key] = value;
  save();
  return data;
}

module.exports = { load, getAll, get, set, defaults };
