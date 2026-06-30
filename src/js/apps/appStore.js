(function() {
  const appId = 'appStore';

  function launch() {
    const title = LANG.getString ? LANG.getString('app.' + appId) : (LANG['app.' + appId] || 'App Store');
    const content = buildContent();
    WindowManager.focusOrCreate(appId, title, content, { width: 850, height: 600 });
    setTimeout(() => {
      const storeContent = document.getElementById('store-content');
      if (storeContent) init(storeContent.closest('.app-window-content') || storeContent.parentElement);
    }, 50);
  }

  function buildContent() {
    return `
      <div style="display:flex;flex-direction:column;height:100%;background:#1e1e2e;color:#cdd6f4;font-family:'Segoe UI',Tahoma,sans-serif;">
        <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;background:#181825;border-bottom:1px solid #313244;">
          <button id="store-back-btn" style="display:none;background:#45475a;color:#cdd6f4;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;font-size:13px;">&larr; Back</button>
          <div style="font-size:18px;font-weight:700;">App Store</div>
          <input id="store-search" type="text" placeholder="Search apps..." style="flex:1;max-width:300px;background:#313244;border:none;color:#cdd6f4;padding:6px 12px;border-radius:6px;font-size:13px;outline:none;margin-left:auto;" />
        </div>
        <div id="store-categories" style="display:flex;gap:8px;padding:10px 16px;border-bottom:1px solid #313244;flex-wrap:wrap;"></div>
        <div id="store-content" style="flex:1;overflow-y:auto;padding:16px;"></div>
        <div id="store-toast" style="position:absolute;bottom:20px;left:50%;transform:translateX(-50%);background:#45475a;color:#cdd6f4;padding:8px 20px;border-radius:8px;font-size:13px;opacity:0;transition:opacity 0.3s;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.3);">Coming soon!</div>
      </div>
    `;
  }

  function init(win) {
    var searchInput = win.querySelector('#store-search');
    var categoriesEl = win.querySelector('#store-categories');
    var contentEl = win.querySelector('#store-content');
    var backBtn = win.querySelector('#store-back-btn');
    var toast = win.querySelector('#store-toast');
    var toastTimeout;

    var preinstalled = ['File Manager','Browser','Settings','Terminal','Task Manager','Calculator','Calendar','Paint'];
    var available = [
      { id: 'code-editor', name: 'Code Editor', desc: 'Full-featured code editor with syntax highlighting', category: 'Development', icon: '{ }', color: '#89b4fa' },
      { id: 'music-player', name: 'Music Player', desc: 'Listen to your favorite music', category: 'Media', icon: '&#9835;', color: '#f9e2af' },
      { id: 'video-player', name: 'Video Player', desc: 'Watch videos and movies', category: 'Media', icon: '&#9654;', color: '#f38ba8' },
      { id: 'email-client', name: 'Email Client', desc: 'Send and receive emails', category: 'Productivity', icon: '&#9993;', color: '#a6e3a1' },
      { id: 'notes', name: 'Notes', desc: 'Write and organize notes', category: 'Productivity', icon: '&#128221;', color: '#fab387' },
      { id: 'clock', name: 'Clock', desc: 'World clock and alarms', category: 'Utilities', icon: '&#128340;', color: '#cba6f7' }
    ];

    var allApps = [
      { id: 'file-manager', name: 'File Manager', desc: 'Browse and manage files', category: 'Utilities', icon: '&#128193;', color: '#89b4fa', preinstalled: true },
      { id: 'browser', name: 'Browser', desc: 'Browse the web', category: 'Utilities', icon: '&#127760;', color: '#a6e3a1', preinstalled: true },
      { id: 'settings', name: 'Settings', desc: 'System settings and preferences', category: 'Utilities', icon: '&#9881;', color: '#f9e2af', preinstalled: true },
      { id: 'terminal', name: 'Terminal', desc: 'Command line interface', category: 'Utilities', icon: '&#9775;', color: '#f38ba8', preinstalled: true },
      { id: 'task-manager', name: 'Task Manager', desc: 'Monitor system processes', category: 'Utilities', icon: '&#9881;', color: '#fab387', preinstalled: true },
      { id: 'calculator', name: 'Calculator', desc: 'Perform calculations', category: 'Utilities', icon: '&#43;', color: '#cba6f7', preinstalled: true },
      { id: 'calendar', name: 'Calendar', desc: 'View dates and events', category: 'Productivity', icon: '&#128197;', color: '#89b4fa', preinstalled: true },
      { id: 'paint', name: 'Paint', desc: 'Draw and create images', category: 'Media', icon: '&#127912;', color: '#a6e3a1', preinstalled: true }
    ].concat(available);

    var categories = ['All', 'Productivity', 'Development', 'Media', 'Utilities'];
    var currentCategory = 'All';
    var searchQuery = '';
    var detailView = null;

    function showToast(msg) {
      toast.textContent = msg;
      toast.style.opacity = '1';
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(function() { toast.style.opacity = '0'; }, 2000);
    }

    function renderCategories() {
      categoriesEl.innerHTML = '';
      categories.forEach(function(cat) {
        var btn = document.createElement('button');
        btn.textContent = cat;
        btn.style.cssText = 'background:' + (cat === currentCategory ? '#cba6f7' : '#313244') + ';color:' + (cat === currentCategory ? '#1e1e2e' : '#cdd6f4') + ';border:none;padding:5px 14px;border-radius:16px;cursor:pointer;font-size:13px;font-weight:' + (cat === currentCategory ? '600' : '400') + ';';
        btn.addEventListener('click', function() {
          currentCategory = cat;
          detailView = null;
          backBtn.style.display = 'none';
          renderCategories();
          renderGrid();
        });
        categoriesEl.appendChild(btn);
      });
    }

    function renderGrid() {
      contentEl.innerHTML = '';
      var filtered = allApps.filter(function(app) {
        var catMatch = currentCategory === 'All' || app.category === currentCategory;
        var searchMatch = !searchQuery || app.name.toLowerCase().includes(searchQuery.toLowerCase()) || app.desc.toLowerCase().includes(searchQuery.toLowerCase());
        return catMatch && searchMatch;
      });

      if (!filtered.length) {
        contentEl.innerHTML = '<div style="text-align:center;padding:40px;color:#6c7086;">No apps found</div>';
        return;
      }

      var grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;';

      filtered.forEach(function(app) {
        var card = document.createElement('div');
        var isInstalled = preinstalled.indexOf(app.name) !== -1;
        card.style.cssText = 'background:#181825;border-radius:12px;padding:16px;border:1px solid #313244;cursor:pointer;transition:transform 0.15s,box-shadow 0.15s;';
        card.onmouseenter = function() { card.style.transform = 'translateY(-2px)'; card.style.boxShadow = '0 4px 16px rgba(0,0,0,0.3)'; };
        card.onmouseleave = function() { card.style.transform = ''; card.style.boxShadow = ''; };

        card.innerHTML = `
          <div style="width:48px;height:48px;border-radius:12px;background:${app.color};display:flex;align-items:center;justify-content:center;font-size:22px;color:#1e1e2e;margin-bottom:10px;">${app.icon}</div>
          <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${app.name}</div>
          <div style="font-size:12px;color:#6c7086;margin-bottom:8px;line-height:1.3;">${app.desc}</div>
          <div style="font-size:12px;color:#f9e2af;margin-bottom:10px;">${'★'.repeat(4)}${'☆'.repeat(1)}</div>
        `;

        var btn = document.createElement('button');
        if (isInstalled) {
          btn.textContent = 'Open';
          btn.style.background = '#cba6f7';
          btn.style.color = '#1e1e2e';
        } else {
          btn.textContent = 'Install';
          btn.style.background = '#313244';
          btn.style.color = '#cdd6f4';
        }
        btn.style.cssText += ';border:none;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;width:100%;';
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          if (isInstalled) {
            if (window.apps && window.apps[app.id] && window.apps[app.id].launch) {
              window.apps[app.id].launch();
            } else {
              showToast('Opening ' + app.name + '...');
            }
          } else {
            var btnEl = this;
            btnEl.textContent = 'Installing...';
            btnEl.style.background = '#a6e3a1';
            btnEl.style.color = '#1e1e2e';
            setTimeout(function() {
              btnEl.textContent = 'Installed';
              btnEl.style.background = '#cba6f7';
              showToast(app.name + ' has been installed!');
            }, 1200);
          }
        });

        card.appendChild(btn);

        card.addEventListener('click', function() {
          showDetail(app);
        });

        grid.appendChild(card);
      });

      contentEl.appendChild(grid);
    }

    function showDetail(app) {
      detailView = app;
      backBtn.style.display = 'inline-block';
      var isInstalled = preinstalled.indexOf(app.name) !== -1;

      contentEl.innerHTML = `
        <div style="max-width:600px;margin:0 auto;">
          <button id="detail-install-btn" style="background:${isInstalled ? '#cba6f7' : '#313244'};color:${isInstalled ? '#1e1e2e' : '#cdd6f4'};border:none;padding:8px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;margin-bottom:20px;">${isInstalled ? 'Open' : 'Install'}</button>
          <div style="display:flex;gap:20px;margin-bottom:24px;">
            <div style="width:80px;height:80px;border-radius:16px;background:${app.color};display:flex;align-items:center;justify-content:center;font-size:36px;color:#1e1e2e;flex-shrink:0;">${app.icon}</div>
            <div>
              <div style="font-size:24px;font-weight:700;margin-bottom:4px;">${app.name}</div>
              <div style="font-size:14px;color:#6c7086;margin-bottom:8px;">${app.desc}</div>
              <div style="font-size:13px;color:#f9e2af;">${'★'.repeat(4)}${'☆'.repeat(1)} <span style="color:#6c7086;">4.0</span></div>
              <div style="font-size:12px;color:#6c7086;margin-top:6px;">Category: ${app.category}</div>
            </div>
          </div>
          <div style="background:#181825;border-radius:12px;padding:16px;border:1px solid #313244;">
            <div style="font-weight:600;margin-bottom:8px;">About</div>
            <div style="font-size:13px;color:#6c7086;line-height:1.5;">${app.name} is a powerful application for OCOS. It provides a seamless experience with an intuitive interface and robust functionality. Version 1.0.0 is available now.</div>
            <div style="margin-top:12px;font-size:12px;color:#6c7086;">Size: ${(Math.random() * 50 + 5).toFixed(1)} MB</div>
            <div style="font-size:12px;color:#6c7086;">Updated: ${new Date().toLocaleDateString()}</div>
          </div>
        </div>
      `;

      var detailBtn = contentEl.querySelector('#detail-install-btn');
      detailBtn.addEventListener('click', function() {
        if (isInstalled) {
          if (window.apps && window.apps[app.id] && window.apps[app.id].launch) {
            window.apps[app.id].launch();
          }
        } else {
          this.textContent = 'Installing...';
          this.style.background = '#a6e3a1';
          this.style.color = '#1e1e2e';
          var btn = this;
          setTimeout(function() {
            btn.textContent = 'Installed';
            btn.style.background = '#cba6f7';
            showToast(app.name + ' has been installed!');
          }, 1200);
        }
      });
    }

    backBtn.addEventListener('click', function() {
      detailView = null;
      backBtn.style.display = 'none';
      renderGrid();
    });

    searchInput.addEventListener('input', function() {
      searchQuery = this.value;
      detailView = null;
      backBtn.style.display = 'none';
      renderGrid();
    });

    renderCategories();
    renderGrid();
  }

  window.apps = window.apps || {};
  window.apps[appId] = {
    launch: launch
  };
})();
