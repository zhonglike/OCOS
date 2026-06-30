(function() {
  const appId = 'fileManager';

  let currentPath = '';
  let historyStack = [];
  let forwardStack = [];
  let isGridView = true;
  let homeDir = '';
  let drives = [];
  let sidebarItems = [];

  async function getHomeDir() {
    if (window.ocosAPI && window.ocosAPI.getHomeDir) {
      homeDir = await window.ocosAPI.getHomeDir();
    } else {
      homeDir = 'C:\\Users\\Default';
    }
    return homeDir;
  }

  async function getDrives() {
    if (window.ocosAPI && window.ocosAPI.getDrives) {
      drives = await window.ocosAPI.getDrives();
    } else {
      drives = ['C:\\'];
    }
    return drives;
  }

  function getCommonPaths() {
    const home = homeDir;
    return [
      { label: 'Desktop', path: home + '\\Desktop' },
      { label: 'Downloads', path: home + '\\Downloads' },
      { label: 'Documents', path: home + '\\Documents' },
      { label: 'Pictures', path: home + '\\Pictures' },
      { label: 'Music', path: home + '\\Music' },
      { label: 'Videos', path: home + '\\Videos' }
    ];
  }

  async function initSidebarItems() {
    await getDrives();
    await getHomeDir();
    sidebarItems = [];
    drives.forEach(d => {
      sidebarItems.push({ label: d, path: d, isDrive: true });
    });
    sidebarItems.push({ label: '---', path: '', isSeparator: true });
    getCommonPaths().forEach(cp => {
      sidebarItems.push({ label: cp.label, path: cp.path, isDrive: false });
    });
    if (!currentPath) {
      currentPath = homeDir;
    }
  }

  async function readDirectory(dirPath) {
    if (window.ocosAPI && window.ocosAPI.readDirectory) {
      const result = await window.ocosAPI.readDirectory(dirPath);
      if (result.success) {
        return result.entries;
      }
      return [];
    }
    return [];
  }

  async function getPathInfo(targetPath) {
    if (window.ocosAPI && window.ocosAPI.getPathInfo) {
      const result = await window.ocosAPI.getPathInfo(targetPath);
      return result.success ? result.info : null;
    }
    return null;
  }

  function navigateTo(path) {
    historyStack.push(currentPath);
    forwardStack = [];
    currentPath = path;
    render();
  }

  function goBack() {
    if (historyStack.length === 0) return;
    forwardStack.push(currentPath);
    currentPath = historyStack.pop();
    render();
  }

  function goForward() {
    if (forwardStack.length === 0) return;
    historyStack.push(currentPath);
    currentPath = forwardStack.pop();
    render();
  }

  function getParentPath(p) {
    if (!p || p === '' || p === '\\') return '';
    const normalized = p.replace(/\/$/, '').replace(/\\$/, '');
    const idx = Math.max(normalized.lastIndexOf('\\'), normalized.lastIndexOf('/'));
    if (idx <= 0) {
      return normalized.substring(0, 2) === normalized ? normalized : (normalized[0] || '') + ':\\';
    }
    return normalized.substring(0, idx);
  }

  function getDriveFromPath(p) {
    if (!p) return '';
    if (p.length >= 2 && p[1] === ':') return p.substring(0, 2) + '\\';
    return '';
  }

  function formatSize(bytes) {
    if (bytes === 0) return '-';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const val = (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0);
    return val + ' ' + units[i];
  }

  function formatDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function getIconForName(name, isDir) {
    if (isDir) return '📁';
    const ext = (name.split('.').pop() || '').toLowerCase();
    const iconMap = {
      txt: '📄', md: '📄', json: '📋', xml: '📋',
      js: '📜', ts: '📜', py: '📜', html: '🌐', css: '🎨',
      png: '🖼', jpg: '🖼', jpeg: '🖼', gif: '🖼', svg: '🖼', webp: '🖼',
      mp3: '🎵', wav: '🎵', flac: '🎵', ogg: '🎵',
      mp4: '🎬', avi: '🎬', mkv: '🎬', mov: '🎬',
      zip: '📦', rar: '📦', '7z': '📦', tar: '📦', gz: '📦',
      pdf: '📕', doc: '📕', docx: '📕', xls: '📊', xlsx: '📊', ppt: '📊', pptx: '📊',
      exe: '⚙️', dll: '⚙️', msi: '⚙️',
      '': '📄'
    };
    return iconMap[ext] || '📄';
  }

  function buildContent() {
    return `
      <div class="fm-root" style="display:flex;flex-direction:column;height:100%;font-family:Segoe UI,sans-serif;font-size:13px;color:#ccc;background:#1e1e2e;">
        <style>
          .fm-toolbar { display:flex; align-items:center; gap:4px; padding:6px 8px; background:#252536; border-bottom:1px solid #333; }
          .fm-nav-btn { background:none; border:none; color:#888; cursor:pointer; padding:4px 8px; border-radius:4px; font-size:16px; }
          .fm-nav-btn:hover { background:#333; color:#fff; }
          .fm-nav-btn:disabled { color:#444; cursor:default; }
          .fm-path-bar { flex:1; margin:0 8px; padding:4px 8px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:4px; color:#aaa; font-size:12px; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
          .fm-path-bar:hover { border-color:#5a5a8c; }
          .fm-view-toggle { background:none; border:none; color:#888; cursor:pointer; padding:4px 6px; border-radius:4px; font-size:14px; }
          .fm-view-toggle:hover { background:#333; color:#fff; }
          .fm-view-toggle.active { color:#6c6cf0; }
          .fm-body { display:flex; flex:1; overflow:hidden; }
          .fm-sidebar { width:160px; background:#1a1a2e; border-right:1px solid #333; padding:8px 0; overflow-y:auto; flex-shrink:0; }
          .fm-sidebar-item { padding:8px 16px; cursor:pointer; color:#999; font-size:12px; display:flex; align-items:center; gap:8px; }
          .fm-sidebar-item:hover { background:#25253e; color:#fff; }
          .fm-sidebar-item.active { background:#2a2a4a; color:#6c6cf0; border-left:3px solid #6c6cf0; }
          .fm-sidebar-item.sidebar-sep { padding:4px 16px; color:#444; font-size:10px; text-transform:uppercase; letter-spacing:0.5px; cursor:default; }
          .fm-sidebar-item.sidebar-sep:hover { background:transparent; color:#444; }
          .fm-sidebar-icon { width:16px; text-align:center; flex-shrink:0; }
          .fm-main { flex:1; overflow-y:auto; padding:12px; }
          .fm-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(90px,1fr)); gap:8px; }
          .fm-grid-item { display:flex; flex-direction:column; align-items:center; padding:12px 8px; border-radius:6px; cursor:pointer; }
          .fm-grid-item:hover { background:#2a2a4a; }
          .fm-grid-item.selected { background:#333366; }
          .fm-grid-icon { font-size:36px; margin-bottom:4px; }
          .fm-grid-label { font-size:11px; color:#aaa; text-align:center; word-break:break-all; max-width:80px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
          .fm-list { width:100%; border-collapse:collapse; }
          .fm-list th { text-align:left; padding:6px 12px; border-bottom:1px solid #333; color:#888; font-size:11px; font-weight:600; }
          .fm-list td { padding:6px 12px; border-bottom:1px solid #2a2a2a; font-size:12px; color:#aaa; }
          .fm-list tr:hover { background:#2a2a4a; }
          .fm-list tr.selected { background:#333366; }
          .fm-list-icon { margin-right:6px; }
          .fm-empty { text-align:center; padding:40px; color:#555; font-size:14px; }
          .fm-loading { text-align:center; padding:40px; color:#6c6cf0; font-size:14px; }
        </style>
        <div class="fm-toolbar">
          <button class="fm-nav-btn" id="fm-back" title="Back">◀</button>
          <button class="fm-nav-btn" id="fm-forward" title="Forward">▶</button>
          <div class="fm-path-bar" id="fm-path-bar"></div>
          <button class="fm-view-toggle active" id="fm-grid-view" title="Grid View">⊞</button>
          <button class="fm-view-toggle" id="fm-list-view" title="List View">☰</button>
        </div>
        <div class="fm-body">
          <div class="fm-sidebar" id="fm-sidebar"></div>
          <div class="fm-main" id="fm-main"></div>
        </div>
      </div>
    `;
  }

  async function render() {
    const root = document.querySelector('.fm-root');
    if (!root) return;

    root.querySelector('#fm-path-bar').textContent = currentPath || '';

    root.querySelector('#fm-back').disabled = historyStack.length === 0;
    root.querySelector('#fm-forward').disabled = forwardStack.length === 0;

    const sidebar = root.querySelector('#fm-sidebar');
    sidebar.innerHTML = sidebarItems.map(item => {
      if (item.isSeparator) {
        return `<div class="fm-sidebar-item sidebar-sep">Locations</div>`;
      }
      const isActive = currentPath === item.path || (item.isDrive && getDriveFromPath(currentPath) === item.path);
      const icon = item.isDrive ? '💾' : '📂';
      return `<div class="fm-sidebar-item${isActive ? ' active' : ''}" data-path="${item.path}">
        <span class="fm-sidebar-icon">${icon}</span>${item.label}
      </div>`;
    }).join('');
    sidebar.querySelectorAll('.fm-sidebar-item:not(.sidebar-sep)').forEach(el => {
      el.addEventListener('click', () => {
        const targetPath = el.dataset.path;
        if (targetPath) navigateTo(targetPath);
      });
    });

    const main = root.querySelector('#fm-main');
    main.innerHTML = '<div class="fm-loading">Loading...</div>';

    try {
      const entries = await readDirectory(currentPath);
      if (entries.length === 0) {
        main.innerHTML = '<div class="fm-empty">This folder is empty</div>';
        return;
      }

      if (isGridView) {
        main.innerHTML = `<div class="fm-grid">${entries.map(entry => {
          return `<div class="fm-grid-item" data-name="${entry.name}" data-type="${entry.isDirectory ? 'folder' : 'file'}" data-path="${currentPath}\\${entry.name}">
            <div class="fm-grid-icon">${getIconForName(entry.name, entry.isDirectory)}</div>
            <div class="fm-grid-label">${entry.name}</div>
          </div>`;
        }).join('')}</div>`;

        main.querySelectorAll('.fm-grid-item').forEach(el => {
          el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type, el.dataset.path));
          el.addEventListener('click', (e) => {
            main.querySelectorAll('.fm-grid-item').forEach(i => i.classList.remove('selected'));
            el.classList.add('selected');
          });
        });
      } else {
        main.innerHTML = `<table class="fm-list"><thead><tr><th>Name</th><th>Date Modified</th><th>Size</th></tr></thead><tbody>${entries.map(entry => {
          const isFolder = entry.isDirectory;
          return `<tr data-name="${entry.name}" data-type="${isFolder ? 'folder' : 'file'}" data-path="${currentPath}\\${entry.name}">
            <td><span class="fm-list-icon">${getIconForName(entry.name, isFolder)}</span>${entry.name}</td>
            <td>${formatDate(entry.mtime)}</td>
            <td>${isFolder ? '-' : formatSize(entry.size)}</td>
          </tr>`;
        }).join('')}</tbody></table>`;

        main.querySelectorAll('tr').forEach(el => {
          el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type, el.dataset.path));
          el.addEventListener('click', (e) => {
            main.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            el.classList.add('selected');
          });
        });
      }
    } catch (e) {
      main.innerHTML = '<div class="fm-empty">Error reading directory</div>';
    }
  }

  function onItemDblClick(name, type, fullPath) {
    if (type === 'folder') {
      navigateTo(fullPath);
    }
  }

  async function launch() {
    await initSidebarItems();
    if (!currentPath && drives.length > 0) {
      currentPath = drives[0];
    }

    const content = buildContent();
    WindowManager.createWindow(appId, LANG.getString('app.fileManager'), content, {
      width: 900, height: 600
    });

    setTimeout(() => {
      const root = document.querySelector('.fm-root');
      if (!root) return;

      root.querySelector('#fm-back').addEventListener('click', goBack);
      root.querySelector('#fm-forward').addEventListener('click', goForward);

      root.querySelector('#fm-grid-view').addEventListener('click', () => {
        isGridView = true;
        root.querySelector('#fm-grid-view').classList.add('active');
        root.querySelector('#fm-list-view').classList.remove('active');
        render();
      });
      root.querySelector('#fm-list-view').addEventListener('click', () => {
        isGridView = false;
        root.querySelector('#fm-list-view').classList.add('active');
        root.querySelector('#fm-grid-view').classList.remove('active');
        render();
      });

      render();
    }, 50);
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
