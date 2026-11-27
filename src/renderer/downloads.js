const listEl = document.getElementById('list');
const openFolderBtn = document.getElementById('openFolder');
const clearBtn = document.getElementById('clear');

function fmtBytes(n) {
  if (!n || n < 0) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i += 1; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${u[i]}`;
}
function fmtSpeed(n) { return n > 0 ? `${fmtBytes(n)}/s` : ''; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function actionButtons(d) {
  const b = [];
  if (d.state === 'progressing') b.push(['pause', 'Pause']);
  if (d.state === 'paused' || d.state === 'interrupted') b.push(['resume', 'Resume']);
  if (['progressing', 'paused', 'interrupted'].includes(d.state)) b.push(['cancel', 'Cancel']);
  if (d.state === 'completed') { b.push(['open', 'Open']); b.push(['show', 'Show in folder']); }
  if (['cancelled', 'interrupted'].includes(d.state) && d.via !== 'abdm') b.push(['retry', 'Retry']);
  if (d.path) b.push(['show', 'Show in folder']);
  return Array.from(new Map(b.map((x) => [x[0] + x[1], x])).values());
}

function render(downloads) {
  if (!downloads.length) { listEl.innerHTML = '<div class="empty">No downloads yet.</div>'; return; }
  listEl.innerHTML = downloads.map((d) => {
    const pct = d.total > 0 ? Math.min(100, (d.received / d.total) * 100) : 0;
    const meta = [d.state, d.via === 'abdm' ? 'ABDM' : 'native', d.total ? `${fmtBytes(d.received)} / ${fmtBytes(d.total)}` : fmtBytes(d.received), fmtSpeed(d.speed)].filter(Boolean).join(' · ');
    const actions = actionButtons(d).map(([act, label]) => `<button data-id="${escapeHtml(d.id)}" data-act="${act}">${label}</button>`).join('');
    const bar = ['progressing', 'paused', 'interrupted'].includes(d.state) ? `<div class="bar"><div class="fill" style="width:${pct}%"></div></div>` : '';
    return `<div class="item"><div class="row"><div><div class="name">${escapeHtml(d.filename || 'download')}</div><div class="meta">${escapeHtml(meta)}</div></div></div>${bar}<div class="actions">${actions}</div></div>`;
  }).join('');
}

async function refresh() { render(await window.cinejoy.getDownloads()); }
listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  render(await window.cinejoy.downloadAction(btn.dataset.id, btn.dataset.act));
});
openFolderBtn.onclick = () => window.cinejoy.openDownloadsFolder();
clearBtn.onclick = async () => render(await window.cinejoy.clearCompleted());
window.cinejoy.onDownloadsUpdated(render);
refresh();
