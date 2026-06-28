(function() {
  const appId = 'browser';

  let tabs = [];
  let activeTabId = null;
  let tabCounter = 0;
  let history = [];

  const bookmarks = [
    { title: 'Google', url: 'https://www.google.com' },
    { title: 'GitHub', url: 'https://github.com' },
    { title: 'Wikipedia', url: 'https://www.wikipedia.org' },
    { title: 'opencode.ai', url: 'https://opencode.ai' }
  ];

  const quickLinks = [
    { title: 'Google', url: 'https://www.google.com', icon: 'G' },
    { title: 'GitHub', url: 'https://github.com', icon: 'GH' },
    { title: 'Wikipedia', url: 'https://www.wikipedia.org', icon: 'W' },
    { title: 'opencode.ai', url: 'https://opencode.ai', icon: 'OC' },
    { title: 'YouTube', url: 'https://www.youtube.com', icon: 'YT' },
    { title: 'Reddit', url: 'https://www.reddit.com', icon: 'R' }
  ];

  function createTab(url) {
    const id = 'tab-' + (++tabCounter);
    const tab = {
      id: id,
      title: 'New Tab',
      url: url || 'about:newtab',
      history: [url || 'about:newtab'],
      historyIndex: 0
    };
    tabs.push(tab);
    return id;
  }

  function closeTab(tabId) {
    const idx = tabs.findIndex(t => t.id === tabId);
    if (idx === -1) return;
    tabs.splice(idx, 1);
    if (tabs.length === 0) {
      createTab('about:newtab');
    }
    if (activeTabId === tabId) {
      activeTabId = tabs[Math.min(idx, tabs.length - 1)].id;
    }
    renderTabs();
    renderContent();
  }

  function setActiveTab(tabId) {
    activeTabId = tabId;
    renderTabs();
    renderContent();
  }

  function getActiveTab() {
    return tabs.find(t => t.id === activeTabId) || tabs[0];
  }

  function navigateTab(tabId, url) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;
    if (!url || url === 'about:newtab') {
      tab.url = 'about:newtab';
      tab.title = 'New Tab';
      tab.history = ['about:newtab'];
      tab.historyIndex = 0;
      renderTabs();
      renderContent();
      return;
    }
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    tab.history = tab.history.slice(0, tab.historyIndex + 1);
    tab.history.push(url);
    tab.historyIndex = tab.history.length - 1;
    tab.url = url;
    tab.title = url;
    // Add to global history
    if (!history.find(h => h.url === url)) {
      history.push({ url: url, title: url, time: Date.now() });
    }
    renderTabs();
    renderContent();
  }

  function goBack(tabId) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab || tab.historyIndex <= 0) return;
    tab.historyIndex--;
    tab.url = tab.history[tab.historyIndex];
    renderTabs();
    renderContent();
  }

  function goForward(tabId) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab || tab.historyIndex >= tab.history.length - 1) return;
    tab.historyIndex++;
    tab.url = tab.history[tab.historyIndex];
    renderTabs();
    renderContent();
  }

  function refreshTab(tabId) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;
    renderContent();
  }

  function buildContent() {
    return `
      <div class="br-root">
        <style>
          .br-root { display:flex; flex-direction:column; height:100%; font-family:Segoe UI,sans-serif; font-size:13px; color:#ccc; background:#1e1e2e; }
          .br-tab-bar { display:flex; align-items:center; background:#252536; border-bottom:1px solid #333; overflow-x:auto; }
          .br-tab { display:flex; align-items:center; padding:6px 12px; cursor:pointer; color:#888; font-size:12px; border-right:1px solid #333; min-width:100px; max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; background:#1a1a2e; }
          .br-tab:hover { background:#2a2a4a; }
          .br-tab.active { background:#1e1e2e; color:#fff; border-bottom:2px solid #6c6cf0; }
          .br-tab-close { margin-left:6px; background:none; border:none; color:#888; cursor:pointer; font-size:12px; padding:0 2px; border-radius:2px; }
          .br-tab-close:hover { background:#6c3030; color:#fff; }
          .br-new-tab { padding:4px 8px; cursor:pointer; color:#888; font-size:18px; background:none; border:none; }
          .br-new-tab:hover { color:#fff; }
          .br-toolbar { display:flex; align-items:center; gap:4px; padding:4px 8px; background:#1e1e2e; border-bottom:1px solid #333; }
          .br-nav-btn { background:none; border:none; color:#888; cursor:pointer; padding:4px 8px; border-radius:4px; font-size:14px; }
          .br-nav-btn:hover { background:#333; color:#fff; }
          .br-nav-btn:disabled { color:#444; cursor:default; }
          .br-url-bar { flex:1; padding:4px 8px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:4px; color:#aaa; font-size:12px; }
          .br-url-bar:focus { outline:none; border-color:#6c6cf0; color:#fff; }
          .br-go-btn { padding:4px 12px; background:#6c6cf0; color:#fff; border:none; border-radius:4px; cursor:pointer; font-size:12px; }
          .br-go-btn:hover { background:#5a5ad8; }
          .br-bookmarks { display:flex; align-items:center; gap:2px; padding:2px 8px; background:#1a1a2e; border-bottom:1px solid #333; overflow-x:auto; }
          .br-bookmark { padding:4px 10px; cursor:pointer; color:#888; font-size:11px; border-radius:3px; white-space:nowrap; }
          .br-bookmark:hover { background:#2a2a4a; color:#fff; }
          .br-content { flex:1; position:relative; overflow:hidden; }
          .br-iframe { width:100%; height:100%; border:none; background:#fff; }
          .br-newtab { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; background:#1e1e2e; padding:40px; }
          .br-newtab-logo { font-size:48px; color:#6c6cf0; margin-bottom:16px; font-weight:bold; }
          .br-newtab-search { display:flex; width:500px; margin-bottom:32px; }
          .br-newtab-input { flex:1; padding:10px 16px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:6px 0 0 6px; color:#eee; font-size:14px; }
          .br-newtab-input:focus { outline:none; border-color:#6c6cf0; }
          .br-newtab-go { padding:10px 20px; background:#6c6cf0; color:#fff; border:none; border-radius:0 6px 6px 0; cursor:pointer; font-size:14px; }
          .br-newtab-go:hover { background:#5a5ad8; }
          .br-quick-links { display:flex; gap:16px; flex-wrap:wrap; justify-content:center; }
          .br-quick-link { display:flex; flex-direction:column; align-items:center; gap:6px; cursor:pointer; padding:12px; border-radius:8px; }
          .br-quick-link:hover { background:#2a2a4a; }
          .br-quick-icon { width:48px; height:48px; border-radius:12px; background:#252536; display:flex; align-items:center; justify-content:center; font-size:16px; font-weight:bold; color:#6c6cf0; }
          .br-quick-label { font-size:11px; color:#888; }
        </style>
        <div class="br-tab-bar" id="br-tab-bar"></div>
        <div class="br-toolbar">
          <button class="br-nav-btn" id="br-back" title="Back">◀</button>
          <button class="br-nav-btn" id="br-forward" title="Forward">▶</button>
          <button class="br-nav-btn" id="br-refresh" title="Refresh">↻</button>
          <input class="br-url-bar" id="br-url" type="text" placeholder="Enter URL..." />
          <button class="br-go-btn" id="br-go">Go</button>
        </div>
        <div class="br-bookmarks" id="br-bookmarks"></div>
        <div class="br-content" id="br-content"></div>
      </div>
    `;
  }

  function renderTabs() {
    const bar = document.querySelector('#br-tab-bar');
    if (!bar) return;
    bar.innerHTML = tabs.map(tab => {
      const isActive = tab.id === activeTabId;
      let displayTitle = tab.title;
      if (displayTitle === 'about:newtab' || !displayTitle) displayTitle = 'New Tab';
      if (displayTitle.length > 20) displayTitle = displayTitle.substring(0, 20) + '…';
      return `<div class="br-tab${isActive ? ' active' : ''}" data-tab-id="${tab.id}">
        <span>${displayTitle}</span>
        <button class="br-tab-close" data-tab-id="${tab.id}">×</button>
      </div>`;
    }).join('');
    bar.innerHTML += `<button class="br-new-tab" id="br-new-tab">+</button>`;

    bar.querySelectorAll('.br-tab').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.br-tab-close')) return;
        setActiveTab(el.dataset.tabId);
      });
    });
    bar.querySelectorAll('.br-tab-close').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(el.dataset.tabId);
      });
    });
    bar.querySelector('#br-new-tab').addEventListener('click', () => {
      const id = createTab('about:newtab');
      activeTabId = id;
      renderTabs();
      renderContent();
    });
  }

  function renderBookmarks() {
    const bar = document.querySelector('#br-bookmarks');
    if (!bar) return;
    bar.innerHTML = bookmarks.map(b => `<div class="br-bookmark" data-url="${b.url}">${b.title}</div>`).join('');
    bar.querySelectorAll('.br-bookmark').forEach(el => {
      el.addEventListener('click', () => {
        const tab = getActiveTab();
        if (tab) navigateTab(tab.id, el.dataset.url);
      });
    });
  }

  function renderContent() {
    const container = document.querySelector('#br-content');
    if (!container) return;
    const tab = getActiveTab();
    if (!tab) return;

    const urlBar = document.querySelector('#br-url');
    if (urlBar) urlBar.value = tab.url !== 'about:newtab' ? tab.url : '';

    const backBtn = document.querySelector('#br-back');
    const fwdBtn = document.querySelector('#br-forward');
    if (backBtn) backBtn.disabled = tab.historyIndex <= 0;
    if (fwdBtn) fwdBtn.disabled = tab.historyIndex >= tab.history.length - 1;

    if (tab.url === 'about:newtab') {
      container.innerHTML = `
        <div class="br-newtab">
          <div class="br-newtab-logo">🌐 OCOS</div>
          <div class="br-newtab-search">
            <input class="br-newtab-input" id="br-newtab-input" type="text" placeholder="Search or enter URL..." />
            <button class="br-newtab-go" id="br-newtab-go">Go</button>
          </div>
          <div class="br-quick-links" id="br-quick-links"></div>
        </div>
      `;
      const searchInput = container.querySelector('#br-newtab-input');
      const searchBtn = container.querySelector('#br-newtab-go');
      const doSearch = () => {
        const val = searchInput.value.trim();
        if (val) navigateTab(tab.id, val);
      };
      searchBtn.addEventListener('click', doSearch);
      searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
      setTimeout(() => searchInput.focus(), 50);

      const ql = container.querySelector('#br-quick-links');
      ql.innerHTML = quickLinks.map(l => `
        <div class="br-quick-link" data-url="${l.url}">
          <div class="br-quick-icon">${l.icon}</div>
          <div class="br-quick-label">${l.title}</div>
        </div>
      `).join('');
      ql.querySelectorAll('.br-quick-link').forEach(el => {
        el.addEventListener('click', () => navigateTab(tab.id, el.dataset.url));
      });
    } else {
      container.innerHTML = `<iframe class="br-iframe" src="${tab.url}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>`;
      // Try to set title from iframe if possible
      try {
        const iframe = container.querySelector('iframe');
        if (iframe) {
          iframe.addEventListener('load', () => {
            try {
              const doc = iframe.contentDocument || iframe.contentWindow.document;
              if (doc && doc.title) {
                tab.title = doc.title;
                renderTabs();
              }
            } catch(e) { /* cross-origin restriction */ }
          });
        }
      } catch(e) {}
    }
  }

  function launch() {
    const content = buildContent();
    WindowManager.createWindow(appId, LANG.getString('app.browser'), content, {
      width: 1000, height: 700
    });

    setTimeout(() => {
      const id = createTab('about:newtab');
      activeTabId = id;
      renderTabs();
      renderBookmarks();
      renderContent();

      const root = document.querySelector('.br-root');
      if (!root) return;

      root.querySelector('#br-back').addEventListener('click', () => {
        const tab = getActiveTab();
        if (tab) goBack(tab.id);
      });
      root.querySelector('#br-forward').addEventListener('click', () => {
        const tab = getActiveTab();
        if (tab) goForward(tab.id);
      });
      root.querySelector('#br-refresh').addEventListener('click', () => {
        const tab = getActiveTab();
        if (tab) refreshTab(tab.id);
      });
      root.querySelector('#br-go').addEventListener('click', () => {
        const url = root.querySelector('#br-url').value.trim();
        const tab = getActiveTab();
        if (tab && url) navigateTab(tab.id, url);
      });
      root.querySelector('#br-url').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const url = e.target.value.trim();
          const tab = getActiveTab();
          if (tab && url) navigateTab(tab.id, url);
        }
      });
    }, 50);
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
