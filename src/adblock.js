const { ElectronBlocker } = require('@ghostery/adblocker-electron');

let blocker = null;
let enabled = false;

async function enable(session) {
  if (enabled) return;
  blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch);
  blocker.enableBlockingInSession(session);
  enabled = true;
}

function disable(session) {
  if (!blocker || !enabled) return;
  try { blocker.disableBlockingInSession(session); } catch (_) {}
  enabled = false;
}

async function setEnabled(session, on) {
  if (on) await enable(session);
  else disable(session);
}

function isEnabled() { return enabled; }

module.exports = { setEnabled, isEnabled };
