const el = document.getElementById('settings');
const schema = [
  ['adBlockEnabled','Ad / tracker blocking','Blocks ads and trackers in the app session.','checkbox'],
  ['sendToAbdm','Send downloads to AB Download Manager','If AB DM is running on localhost, hand off downloads to it; otherwise use native downloader.','checkbox'],
  ['abdmPort','AB Download Manager port','Local API port (default 15151).','number'],
  ['alwaysAskDownloadLocation','Always ask where to save','Show save dialog for each native download.','checkbox'],
  ['miniPlayerAlwaysOnTop','Mini player always on top','Keep PiP/mini player window above others.','checkbox'],
  ['launchAtStartup','Launch at startup','Start Cinejoy when you sign in to Windows.','checkbox'],
  ['clearOnExit','Clear browsing data on exit','Clears cache/storage on app exit.','checkbox'],
  ['userAgent','Custom user agent','Leave blank for default Electron/Chromium UA.','text'],
];

function render(s) {
  el.innerHTML = schema.map(([k,label,desc,type]) => {
    const v = s[k];
    const input = type === 'checkbox'
      ? `<input type="checkbox" data-key="${k}" ${v ? 'checked' : ''}>`
      : `<input type="${type}" data-key="${k}" value="${escapeHtml(v ?? '')}" ${type==='number'?'min="1" max="65535"':''}>`;
    return `<div class="row"><div><div class="label">${label}</div><div class="desc">${desc}</div></div>${input}</div>`;
  }).join('');
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

el.addEventListener('change', async (e) => {
  const i = e.target; const key = i.dataset.key; if (!key) return;
  let val = i.type === 'checkbox' ? i.checked : i.value;
  if (i.type === 'number') val = Number(val);
  render(await window.cinejoy.setSetting(key, val));
});
window.cinejoy.onSettingsUpdated(render);
window.cinejoy.getSettings().then(render);
