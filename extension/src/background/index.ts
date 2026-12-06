// MV3 service worker. Keep it stateless: Chrome may stop it at any time.
// The toolbar icon opens the popup; the popup opens the side panel (needs a user gesture).
chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
  } catch (e) {
    console.error('[background] sidePanel setup failed', e);
  }
  if (details.reason === 'install') {
    // First run: the side panel shows the welcome screen because settings.onboarded is false.
    console.info('[background] Orbital Intelligence installed');
  }
});
