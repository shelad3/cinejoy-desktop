const { app, dialog, shell } = require('electron');
const https = require('https');
const pkg = require('../package.json');

const UPSTREAM_REPO = 'shelad3/cinejoy-desktop';

function repositorySlug() {
  if (process.env.CINEJOY_UPDATE_REPO) return process.env.CINEJOY_UPDATE_REPO;
  const raw = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const match = String(raw || '').match(/github\.com[/:]([^/]+)\/([^/#]+?)(?:\.git)?$/i);
  return match ? `${match[1]}/${match[2]}` : UPSTREAM_REPO;
}

const REPO = repositorySlug();
const PACKAGE_WORD = process.platform === 'linux' ? 'package (AppImage / .deb)' : 'installer';

function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: { 'User-Agent': `cinejoy-desktop/${app.getVersion()}`, 'Accept': 'application/vnd.github+json' },
      timeout: 5000,
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return resolve(getJson(res.headers.location));
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`HTTP ${res.statusCode}`));
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function normalize(v) { return String(v || '').replace(/^v/i, '').trim(); }
function isNewer(latest, current) {
  const a = normalize(latest).split('.').map((n) => parseInt(n, 10) || 0);
  const b = normalize(current).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i] || 0; const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

async function checkForUpdates({ silent = false, parent } = {}) {
  try {
    const release = await getJson(`https://api.github.com/repos/${REPO}/releases/latest`);
    const latest = normalize(release.tag_name);
    const current = normalize(app.getVersion());
    if (isNewer(latest, current)) {
      const url = release.html_url || `https://github.com/${REPO}/releases/latest`;
      const { response } = await dialog.showMessageBox(parent || null, {
        type: 'info',
        buttons: ['Download', 'Later'],
        defaultId: 0,
        cancelId: 1,
        title: 'Update available',
        message: `Cinejoy Desktop v${latest} is available.`,
        detail: `You have v${current}. Download the latest Linux ${PACKAGE_WORD} from GitHub Releases.`,
      });
      if (response === 0) shell.openExternal(url);
      return { update: true, latest, url };
    }
    if (!silent) await dialog.showMessageBox(parent || null, { type: 'info', message: 'You are up to date.', detail: `Cinejoy Desktop v${current} is the latest version.` });
    return { update: false, latest: current };
  } catch (e) {
    if (!silent) await dialog.showMessageBox(parent || null, { type: 'error', message: 'Update check failed', detail: String(e.message || e) });
    return { update: false, error: e };
  }
}

module.exports = { checkForUpdates, REPO, repositorySlug };
