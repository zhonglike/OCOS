(function() {
  const appId = 'fileManager';

  const virtualFS = {
    'Home': { type: 'folder', children: {
      'Documents': { type: 'folder', children: {} },
      'Pictures': { type: 'folder', children: {} },
      'Music': { type: 'folder', children: {} },
      'Downloads': { type: 'folder', children: {} },
      'Desktop': { type: 'folder', children: {
        'Welcome.txt': { type: 'file', content: 'Welcome to OCOS!\nEnjoy your experience.' }
      }},
      'readme.txt': { type: 'file', content: 'OCOS - Opencode Operating System\nVersion 1.0.0' }
    }}
  };

  let currentPath = ['Home'];
  let historyStack = [];
  let forwardStack = [];
  let isGridView = true;
  let sidebarItems = ['Home', 'Documents', 'Pictures', 'Music', 'Downloads', 'Desktop'];

  function getFolder(path) {
    let node = virtualFS;
    for (const seg of path) {
      if (node[seg] && node[seg].type === 'folder') {
        node = node[seg].children;
      } else {
        return null;
      }
    }
    return node;
  }

  function getFolderMeta(path) {
    let node = virtualFS;
    for (const seg of path) {
      if (node[seg] && node[seg].type === 'folder') {
        node = node[seg];
      } else {
        return null;
      }
    }
    return node;
  }

  function getItemContent(path) {
    let node = virtualFS;
    for (let i = 0; i < path.length; i++) {
      const seg = path[i];
      if (node[seg]) {
        node = node[seg];
        if (i < path.length - 1 && node.type === 'folder') {
          node = node.children;
        }
      } else {
        return null;
      }
    }
    return node.type === 'file' ? node.content : null;
  }

  function navigateTo(path) {
    historyStack.push(currentPath.slice());
    forwardStack = [];
    currentPath = path.slice();
    render();
  }

  function goBack() {
    if (historyStack.length === 0) return;
    forwardStack.push(currentPath.slice());
    currentPath = historyStack.pop();
    render();
  }

  function goForward() {
    if (forwardStack.length === 0) return;
    historyStack.push(currentPath.slice());
    currentPath = forwardStack.pop();
    render();
  }

  function buildContent() {
    return `
      <div class="fm-root">
        <style>
          .fm-root { display:flex; flex-direction:column; height:100%; font-family:Segoe UI,sans-serif; font-size:13px; color:#ccc; background:#1e1e2e; }
          .fm-toolbar { display:flex; align-items:center; gap:4px; padding:6px 8px; background:#252536; border-bottom:1px solid #333; }
          .fm-nav-btn { background:none; border:none; color:#888; cursor:pointer; padding:4px 8px; border-radius:4px; font-size:16px; }
          .fm-nav-btn:hover { background:#333; color:#fff; }
          .fm-nav-btn:disabled { color:#444; cursor:default; }
          .fm-path-bar { flex:1; margin:0 8px; padding:4px 8px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:4px; color:#aaa; font-size:12px; cursor:pointer; }
          .fm-path-bar:hover { border-color:#5a5a8c; }
          .fm-search { padding:4px 8px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:4px; color:#aaa; font-size:12px; width:160px; }
          .fm-search:focus { outline:none; border-color:#6c6cf0; }
          .fm-view-toggle { background:none; border:none; color:#888; cursor:pointer; padding:4px 6px; border-radius:4px; font-size:14px; }
          .fm-view-toggle:hover { background:#333; color:#fff; }
          .fm-view-toggle.active { color:#6c6cf0; }
          .fm-body { display:flex; flex:1; overflow:hidden; }
          .fm-sidebar { width:160px; background:#1a1a2e; border-right:1px solid #333; padding:8px 0; overflow-y:auto; }
          .fm-sidebar-item { padding:8px 16px; cursor:pointer; color:#999; font-size:13px; display:flex; align-items:center; gap:8px; }
          .fm-sidebar-item:hover { background:#25253e; color:#fff; }
          .fm-sidebar-item.active { background:#2a2a4a; color:#6c6cf0; border-left:3px solid #6c6cf0; }
          .fm-sidebar-icon { width:16px; text-align:center; }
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
          .fm-context-menu { position:fixed; background:#252536; border:1px solid #444; border-radius:6px; padding:4px 0; min-width:150px; box-shadow:0 4px 16px rgba(0,0,0,0.5); z-index:9999; }
          .fm-context-item { padding:6px 16px; cursor:pointer; color:#ccc; font-size:12px; }
          .fm-context-item:hover { background:#333366; color:#fff; }
          .fm-context-sep { height:1px; background:#333; margin:4px 0; }
          .fm-dialog-overlay { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.6); display:flex; align-items:center; justify-content:center; z-index:10000; }
          .fm-dialog { background:#252536; border:1px solid #444; border-radius:8px; padding:20px; min-width:300px; max-width:500px; }
          .fm-dialog h3 { margin:0 0 12px; color:#eee; font-size:14px; }
          .fm-dialog-content { color:#aaa; font-size:13px; white-space:pre-wrap; max-height:300px; overflow-y:auto; }
          .fm-dialog-input { width:100%; padding:6px 8px; background:#1a1a2e; border:1px solid #3a3a5c; border-radius:4px; color:#eee; margin:8px 0; box-sizing:border-box; }
          .fm-dialog-input:focus { outline:none; border-color:#6c6cf0; }
          .fm-dialog-buttons { display:flex; justify-content:flex-end; gap:8px; margin-top:12px; }
          .fm-btn { padding:6px 16px; border:none; border-radius:4px; cursor:pointer; font-size:12px; }
          .fm-btn-primary { background:#6c6cf0; color:#fff; }
          .fm-btn-primary:hover { background:#5a5ad8; }
          .fm-btn-secondary { background:#333; color:#aaa; }
          .fm-btn-secondary:hover { background:#444; }
          .fm-empty { text-align:center; padding:40px; color:#555; font-size:14px; }
        </style>
        <div class="fm-toolbar">
          <button class="fm-nav-btn" id="fm-back" title="Back">◀</button>
          <button class="fm-nav-btn" id="fm-forward" title="Forward">▶</button>
          <div class="fm-path-bar" id="fm-path-bar"></div>
          <input class="fm-search" id="fm-search" type="text" placeholder="Search..." />
          <button class="fm-view-toggle" id="fm-grid-view" title="Grid View">⊞</button>
          <button class="fm-view-toggle" id="fm-list-view" title="List View">☰</button>
        </div>
        <div class="fm-body">
          <div class="fm-sidebar" id="fm-sidebar"></div>
          <div class="fm-main" id="fm-main"></div>
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.querySelector('.fm-root');
    if (!root) return;

    const folder = getFolder(currentPath);
    const meta = getFolderMeta(currentPath);

    // Path bar
    const pathBar = root.querySelector('#fm-path-bar');
    pathBar.textContent = currentPath.join(' / ');

    // Nav buttons
    const backBtn = root.querySelector('#fm-back');
    const fwdBtn = root.querySelector('#fm-forward');
    backBtn.disabled = historyStack.length === 0;
    fwdBtn.disabled = forwardStack.length === 0;

    // Sidebar
    const sidebar = root.querySelector('#fm-sidebar');
    sidebar.innerHTML = sidebarItems.map(item => {
      const icons = { Home: '🏠', Documents: '📄', Pictures: '🖼', Music: '🎵', Downloads: '📥', Desktop: '🖥' };
      const isActive = currentPath.length === 1 && currentPath[0] === item || currentPath[0] === item;
      return `<div class="fm-sidebar-item${isActive ? ' active' : ''}" data-path="${item}"><span class="fm-sidebar-icon">${icons[item] || '📁'}</span>${item}</div>`;
    }).join('');
    sidebar.querySelectorAll('.fm-sidebar-item').forEach(el => {
      el.addEventListener('click', () => {
        const targetPath = [el.dataset.path];
        navigateTo(targetPath);
      });
    });

    // Main content
    const main = root.querySelector('#fm-main');
    if (!folder) {
      main.innerHTML = '<div class="fm-empty">Folder not found</div>';
      return;
    }

    const entries = Object.entries(folder);
    if (entries.length === 0) {
      main.innerHTML = '<div class="fm-empty">This folder is empty</div>';
      return;
    }

    if (isGridView) {
      main.innerHTML = `<div class="fm-grid">${entries.map(([name, data]) => {
        const isFolder = data.type === 'folder';
        return `<div class="fm-grid-item" data-name="${name}" data-type="${data.type}">
          <div class="fm-grid-icon">${isFolder ? '📁' : '📄'}</div>
          <div class="fm-grid-label">${name}</div>
        </div>`;
      }).join('')}</div>`;
      const items = main.querySelectorAll('.fm-grid-item');
      items.forEach(el => {
        el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type));
        el.addEventListener('click', (e) => {
          items.forEach(i => i.classList.remove('selected'));
          el.classList.add('selected');
        });
        el.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          items.forEach(i => i.classList.remove('selected'));
          el.classList.add('selected');
          showContextMenu(e.clientX, e.clientY, el.dataset.name, el.dataset.type);
        });
      });
    } else {
      main.innerHTML = `<table class="fm-list"><thead><tr><th>Name</th><th>Type</th></tr></thead><tbody>${entries.map(([name, data]) => {
        const isFolder = data.type === 'folder';
        return `<tr data-name="${name}" data-type="${data.type}">
          <td><span class="fm-list-icon">${isFolder ? '📁' : '📄'}</span>${name}</td>
          <td>${isFolder ? 'Folder' : 'File'}</td>
        </tr>`;
      }).join('')}</tbody></table>`;
      const rows = main.querySelectorAll('tr');
      rows.forEach(el => {
        el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type));
        el.addEventListener('click', (e) => {
          rows.forEach(r => r.classList.remove('selected'));
          el.classList.add('selected');
        });
        el.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          rows.forEach(r => r.classList.remove('selected'));
          el.classList.add('selected');
          showContextMenu(e.clientX, e.clientY, el.dataset.name, el.dataset.type);
        });
      });
    }
  }

  function onItemDblClick(name, type) {
    if (type === 'folder') {
      const newPath = currentPath.concat([name]);
      navigateTo(newPath);
    } else {
      const filePath = currentPath.concat([name]);
      const content = getItemContent(filePath);
      showDialog(name, content || 'Unable to read file.');
    }
  }

  function showDialog(title, content) {
    const overlay = document.createElement('div');
    overlay.className = 'fm-dialog-overlay';
    overlay.innerHTML = `
      <div class="fm-dialog">
        <h3>${title}</h3>
        <div class="fm-dialog-content">${content}</div>
        <div class="fm-dialog-buttons">
          <button class="fm-btn fm-btn-primary dialog-close">OK</button>
        </div>
      </div>
    `;
    overlay.querySelector('.dialog-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  function showPrompt(title, placeholder, callback) {
    const overlay = document.createElement('div');
    overlay.className = 'fm-dialog-overlay';
    overlay.innerHTML = `
      <div class="fm-dialog">
        <h3>${title}</h3>
        <input class="fm-dialog-input" type="text" placeholder="${placeholder}" />
        <div class="fm-dialog-buttons">
          <button class="fm-btn fm-btn-secondary prompt-cancel">Cancel</button>
          <button class="fm-btn fm-btn-primary prompt-ok">OK</button>
        </div>
      </div>
    `;
    const input = overlay.querySelector('.fm-dialog-input');
    overlay.querySelector('.prompt-ok').addEventListener('click', () => {
      const val = input.value.trim();
      if (val) callback(val);
      overlay.remove();
    });
    overlay.querySelector('.prompt-cancel').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    setTimeout(() => input.focus(), 50);
  }

  function showContextMenu(x, y, name, type) {
    const existing = document.querySelector('.fm-context-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.className = 'fm-context-menu';
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';

    const isFolder = type === 'folder';
    const folder = getFolder(currentPath);

    menu.innerHTML = `
      <div class="fm-context-item" data-action="new-folder">New Folder</div>
      <div class="fm-context-sep"></div>
      <div class="fm-context-item" data-action="rename">Rename</div>
      <div class="fm-context-item" data-action="delete">Delete</div>
    `;

    menu.querySelectorAll('.fm-context-item').forEach(el => {
      el.addEventListener('click', () => {
        const action = el.dataset.action;
        if (action === 'new-folder') {
          showPrompt('New Folder', 'Folder name', (val) => {
            if (folder && !folder[val]) {
              folder[val] = { type: 'folder', children: {} };
              render();
            }
          });
        } else if (action === 'rename') {
          showPrompt('Rename', 'New name', (val) => {
            if (folder && folder[name] && val && !folder[val]) {
              folder[val] = folder[name];
              delete folder[name];
              render();
            }
          });
        } else if (action === 'delete') {
          if (folder && folder[name]) {
            delete folder[name];
            render();
          }
        }
        menu.remove();
      });
    });

    document.addEventListener('click', () => { if (menu.parentNode) menu.remove(); }, { once: true });
    document.body.appendChild(menu);
  }

  function launch() {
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

      root.querySelector('#fm-search').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const main = root.querySelector('#fm-main');
        const folder = getFolder(currentPath);
        if (!folder) return;
        const entries = Object.entries(folder).filter(([name]) => name.toLowerCase().includes(query));
        if (entries.length === 0) {
          main.innerHTML = '<div class="fm-empty">No results found</div>';
          return;
        }
        if (isGridView) {
          main.innerHTML = `<div class="fm-grid">${entries.map(([name, data]) => {
            const isF = data.type === 'folder';
            return `<div class="fm-grid-item" data-name="${name}" data-type="${data.type}">
              <div class="fm-grid-icon">${isF ? '📁' : '📄'}</div>
              <div class="fm-grid-label">${name}</div>
            </div>`;
          }).join('')}</div>`;
        } else {
          main.innerHTML = `<table class="fm-list"><thead><tr><th>Name</th><th>Type</th></tr></thead><tbody>${entries.map(([name, data]) => {
            const isF = data.type === 'folder';
            return `<tr data-name="${name}" data-type="${data.type}">
              <td><span class="fm-list-icon">${isF ? '📁' : '📄'}</span>${name}</td>
              <td>${isF ? 'Folder' : 'File'}</td>
            </tr>`;
          }).join('')}</tbody></table>`;
        }
        // Rebind events for filtered results
        if (isGridView) {
          main.querySelectorAll('.fm-grid-item').forEach(el => {
            el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type));
            el.addEventListener('contextmenu', (e) => {
              e.preventDefault();
              showContextMenu(e.clientX, e.clientY, el.dataset.name, el.dataset.type);
            });
          });
        } else {
          main.querySelectorAll('tr').forEach(el => {
            el.addEventListener('dblclick', () => onItemDblClick(el.dataset.name, el.dataset.type));
            el.addEventListener('contextmenu', (e) => {
              e.preventDefault();
              showContextMenu(e.clientX, e.clientY, el.dataset.name, el.dataset.type);
            });
          });
        }
      });

      render();
    }, 50);
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
