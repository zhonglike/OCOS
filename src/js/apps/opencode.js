(function() {
  const appId = 'opencode';

  function launch() {
    if (window.ocosAPI && window.ocosAPI.launchOpencode) {
      window.ocosAPI.launchOpencode();
      const content = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#1e1e2e;color:#888;font-family:Segoe UI,sans-serif;gap:16px;">
          <svg viewBox="0 0 24 24" width="48" height="48"><path d="M6 6 L12 2 L18 6 L18 12 L12 16 L6 12 Z" fill="none" stroke="#6c6cf0" stroke-width="1.5"/></svg>
          <div style="font-size:14px;color:#aaa;">Launching Opencode CLI...</div>
          <div style="font-size:12px;color:#666;">A terminal window should open outside OCOS.</div>
        </div>
      `;
      WindowManager.createWindow(appId, 'Opencode', content, {
        width: 450, height: 300, resizable: false
      });
    }
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
