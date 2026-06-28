(function() {
  const appId = 'settings';

  let activeSection = 'general';

  const builtinWallpapers = [
    { name: 'Default Dark', color: '#1e1e2e' },
    { name: 'Default Light', color: '#f5f5f5' },
    { name: 'Blue Gradient', color: '#0a1628' },
    { name: 'Purple Haze', color: '#1a0a2e' },
    { name: 'Green Fields', color: '#0a2e1a' },
    { name: 'Ocean Deep', color: '#0a1e2e' },
    { name: 'Sunset', color: '#2e1a0a' },
    { name: 'Forest', color: '#1a2e0a' }
  ];

  const themes = [
    { id: 'dark', name: 'Dark', primary: '#1e1e2e', accent: '#6c6cf0' },
    { id: 'light', name: 'Light', primary: '#f5f5f5', accent: '#4a4ae0' },
    { id: 'ocean', name: 'Ocean', primary: '#0f1a2e', accent: '#4db8ff' },
    { id: 'forest', name: 'Forest', primary: '#0f1e0f', accent: '#4caf50' },
    { id: 'sunset', name: 'Sunset', primary: '#2e1a0f', accent: '#ff7043' },
    { id: 'neon', name: 'Neon', primary: '#0a0a1a', accent: '#00e5ff' },
    { id: 'lavender', name: 'Lavender', primary: '#1a1a2e', accent: '#b39ddb' }
  ];

  const languageOptions = ['en', 'zh'];

  const shortcutList = [
    { keys: 'Win + D', desc: 'Show Desktop' },
    { keys: 'Win + E', desc: 'Open File Manager' },
    { keys: 'Win + R', desc: 'Run Command' },
    { keys: 'Win + L', desc: 'Lock Screen' },
    { keys: 'Alt + Tab', desc: 'Switch Windows' },
    { keys: 'Alt + F4', desc: 'Close Window' },
    { keys: 'Ctrl + Shift + Esc', desc: 'Task Manager' },
    { keys: 'Ctrl + C', desc: 'Copy' },
    { keys: 'Ctrl + V', desc: 'Paste' },
    { keys: 'Ctrl + X', desc: 'Cut' },
    { keys: 'Ctrl + Z', desc: 'Undo' },
    { keys: 'Ctrl + A', desc: 'Select All' },
    { keys: 'Ctrl + S', desc: 'Save' },
    { keys: 'Ctrl + F', desc: 'Search' },
    { keys: 'F5', desc: 'Refresh' },
    { keys: 'F11', desc: 'Fullscreen' }
  ];

  const startupApps = [
    { id: 'fileManager', name: 'File Manager' },
    { id: 'settings', name: 'Settings' },
    { id: 'browser', name: 'Browser' },
    { id: 'taskManager', name: 'Task Manager' }
  ];

  function loadSetting(key, def) {
    try {
      const val = localStorage.getItem('settings_' + key);
      return val !== null ? JSON.parse(val) : def;
    } catch { return def; }
  }

  function saveSetting(key, val) {
    localStorage.setItem('settings_' + key, JSON.stringify(val));
  }

  function applyTheme(themeId) {
    const theme = themes.find(t => t.id === themeId);
    if (!theme) return;
    if (window.ThemeManager && window.ThemeManager.setTheme) {
      window.ThemeManager.setTheme(themeId);
    }
    saveSetting('theme', themeId);
  }

  function applyWallpaper(wp) {
    let value = wp.color || wp.dataUrl;
    if (value) {
      if (window.ThemeManager && window.ThemeManager.setWallpaper) {
        window.ThemeManager.setWallpaper(value);
      }
    }
    saveSetting('wallpaper', wp);
    if (wp.color) {
      document.body.style.backgroundColor = wp.color;
    }
  }

  function buildContent() {
    return `
      <div class="st-root">
        <style>
          .st-root { display:flex; height:100%; font-family:Segoe UI,sans-serif; font-size:13px; color:#ccc; background:#1e1e2e; }
          .st-sidebar { width:160px; background:#1a1a2e; border-right:1px solid #333; padding:8px 0; overflow-y:auto; flex-shrink:0; }
          .st-sidebar-item { padding:10px 16px; cursor:pointer; color:#999; font-size:12px; }
          .st-sidebar-item:hover { background:#25253e; color:#fff; }
          .st-sidebar-item.active { background:#2a2a4a; color:#6c6cf0; border-left:3px solid #6c6cf0; }
          .st-content { flex:1; overflow-y:auto; padding:24px; }
          .st-section { display:none; }
          .st-section.active { display:block; }
          .st-section h2 { margin:0 0 20px; font-size:16px; color:#eee; font-weight:400; }
          .st-card { background:#252536; border:1px solid #333; border-radius:8px; padding:16px; margin-bottom:12px; }
          .st-card h3 { margin:0 0 12px; font-size:13px; color:#ddd; }
          .st-row { display:flex; align-items:center; justify-content:space-between; padding:8px 0; }
          .st-row label { font-size:12px; color:#aaa; }
          .st-toggle { position:relative; width:40px; height:20px; flex-shrink:0; }
          .st-toggle input { opacity:0; width:0; height:0; }
          .st-toggle-slider { position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background:#333; border-radius:20px; transition:0.3s; }
          .st-toggle-slider:before { content:""; position:absolute; height:16px; width:16px; left:2px; bottom:2px; background:#888; border-radius:50%; transition:0.3s; }
          .st-toggle input:checked + .st-toggle-slider { background:#6c6cf0; }
          .st-toggle input:checked + .st-toggle-slider:before { transform:translateX(20px); background:#fff; }
          .st-wallpaper-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
          .st-wallpaper-item { height:70px; border-radius:8px; cursor:pointer; border:2px solid transparent; display:flex; align-items:flex-end; padding:6px; font-size:10px; color:rgba(255,255,255,0.8); transition:border-color 0.2s; }
          .st-wallpaper-item:hover { border-color:#6c6cf0; }
          .st-wallpaper-item.active { border-color:#6c6cf0; box-shadow:0 0 8px rgba(108,108,240,0.4); }
          .st-theme-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
          .st-theme-item { padding:16px 8px; border-radius:8px; cursor:pointer; text-align:center; font-size:12px; color:#ccc; border:2px solid transparent; transition:border-color 0.2s; }
          .st-theme-item:hover { border-color:#6c6cf0; }
          .st-theme-item.active { border-color:#6c6cf0; box-shadow:0 0 8px rgba(108,108,240,0.4); }
          .st-radio-group { display:flex; gap:20px; }
          .st-radio { display:flex; align-items:center; gap:6px; cursor:pointer; font-size:12px; color:#aaa; }
          .st-radio input { accent-color:#6c6cf0; }
          .st-slider { width:100%; accent-color:#6c6cf0; margin:8px 0; }
          .st-shortcut { display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #2a2a2a; font-size:12px; }
          .st-shortcut-keys { color:#6c6cf0; font-family:monospace; }
          .st-shortcut-desc { color:#aaa; }
          .st-file-input { display:none; }
          .st-btn { padding:6px 16px; border:none; border-radius:4px; cursor:pointer; font-size:12px; }
          .st-btn-primary { background:#6c6cf0; color:#fff; }
          .st-btn-primary:hover { background:#5a5ad8; }
          .st-btn-secondary { background:#333; color:#aaa; }
          .st-btn-secondary:hover { background:#444; }
          .st-about-logo { font-size:40px; text-align:center; padding:16px; color:#6c6cf0; }
          .st-about-info { text-align:center; color:#888; font-size:12px; line-height:2; }
          .st-startup-item { display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-bottom:1px solid #2a2a2a; }
          .st-startup-item label { font-size:12px; color:#aaa; cursor:pointer; }
          .st-desktop-count { display:flex; align-items:center; gap:12px; font-size:12px; color:#aaa; }
        </style>
        <div class="st-sidebar" id="st-sidebar">
          <div class="st-sidebar-item active" data-section="general">General</div>
          <div class="st-sidebar-item" data-section="wallpaper">Wallpaper</div>
          <div class="st-sidebar-item" data-section="theme">Theme</div>
          <div class="st-sidebar-item" data-section="language">Language</div>
          <div class="st-sidebar-item" data-section="sound">Sound</div>
          <div class="st-sidebar-item" data-section="shortcuts">Shortcuts</div>
          <div class="st-sidebar-item" data-section="desktop">Desktop</div>
          <div class="st-sidebar-item" data-section="startup">Startup</div>
          <div class="st-sidebar-item" data-section="about">About</div>
        </div>
        <div class="st-content" id="st-content"></div>
      </div>
    `;
  }

  function renderGeneral() {
    const frosted = loadSetting('frostedGlass', true);
    const animations = loadSetting('animations', true);
    return `
      <div class="st-section active">
        <h2>General</h2>
        <div class="st-card">
          <div class="st-row">
            <label>Frosted Glass Effect</label>
            <label class="st-toggle"><input type="checkbox" id="st-frosted" ${frosted ? 'checked' : ''} /><span class="st-toggle-slider"></span></label>
          </div>
          <div class="st-row">
            <label>Animations</label>
            <label class="st-toggle"><input type="checkbox" id="st-animations" ${animations ? 'checked' : ''} /><span class="st-toggle-slider"></span></label>
          </div>
        </div>
      </div>
    `;
  }

  function renderWallpaper() {
    const current = loadSetting('wallpaper', builtinWallpapers[0]);
    const dynamic = loadSetting('dynamicWallpaper', false);
    return `
      <div class="st-section active">
        <h2>Wallpaper</h2>
        <div class="st-card">
          <h3>Built-in Wallpapers</h3>
          <div class="st-wallpaper-grid">
            ${builtinWallpapers.map(wp => `
              <div class="st-wallpaper-item" data-wp-name="${wp.name}" data-wp-color="${wp.color}" style="background:${wp.color};${current.name === wp.name ? 'border-color:#6c6cf0;' : ''}">
                ${wp.name}
              </div>
            `).join('')}
          </div>
        </div>
        <div class="st-card">
          <div class="st-row">
            <label>Custom Wallpaper</label>
            <button class="st-btn st-btn-secondary" id="st-custom-wallpaper">Choose Image</button>
            <input type="file" class="st-file-input" id="st-wallpaper-file" accept="image/*" />
          </div>
        </div>
        <div class="st-card">
          <div class="st-row">
            <label>Dynamic Wallpaper</label>
            <label class="st-toggle"><input type="checkbox" id="st-dynamic-wallpaper" ${dynamic ? 'checked' : ''} /><span class="st-toggle-slider"></span></label>
          </div>
        </div>
      </div>
    `;
  }

  function renderTheme() {
    const current = loadSetting('theme', 'dark');
    return `
      <div class="st-section active">
        <h2>Theme</h2>
        <div class="st-card">
          <div class="st-theme-grid">
            ${themes.map(t => `
              <div class="st-theme-item" data-theme="${t.id}" style="background:${t.primary};color:${t.accent};${current === t.id ? 'border-color:#6c6cf0;' : ''}">
                ${t.name}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderLanguage() {
    const current = loadSetting('lang', 'en');
    return `
      <div class="st-section active">
        <h2>Language</h2>
        <div class="st-card">
          <div class="st-radio-group">
            <label class="st-radio"><input type="radio" name="st-lang" value="en" ${current === 'en' ? 'checked' : ''} /> English</label>
            <label class="st-radio"><input type="radio" name="st-lang" value="zh" ${current === 'zh' ? 'checked' : ''} /> 中文</label>
          </div>
        </div>
      </div>
    `;
  }

  function renderSound() {
    const enabled = loadSetting('soundEnabled', true);
    const volume = loadSetting('soundVolume', 80);
    return `
      <div class="st-section active">
        <h2>Sound</h2>
        <div class="st-card">
          <div class="st-row">
            <label>Master Sound</label>
            <label class="st-toggle"><input type="checkbox" id="st-sound-enabled" ${enabled ? 'checked' : ''} /><span class="st-toggle-slider"></span></label>
          </div>
          <div class="st-row" style="flex-direction:column;align-items:stretch;">
            <label>Volume: ${volume}%</label>
            <input type="range" class="st-slider" id="st-sound-volume" min="0" max="100" value="${volume}" />
          </div>
        </div>
      </div>
    `;
  }

  function renderShortcuts() {
    return `
      <div class="st-section active">
        <h2>Keyboard Shortcuts</h2>
        <div class="st-card">
          ${shortcutList.map(s => `
            <div class="st-shortcut">
              <span class="st-shortcut-keys">${s.keys}</span>
              <span class="st-shortcut-desc">${s.desc}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderDesktop() {
    const desktopCount = loadSetting('desktopCount', 2);
    const iconSize = loadSetting('iconSize', 48);
    return `
      <div class="st-section active">
        <h2>Desktop</h2>
        <div class="st-card">
          <div class="st-row" style="flex-direction:column;align-items:stretch;">
            <label>Virtual Desktops: ${desktopCount}</label>
            <input type="range" class="st-slider" id="st-desktop-count" min="2" max="4" step="1" value="${desktopCount}" />
          </div>
          <div class="st-row" style="flex-direction:column;align-items:stretch;">
            <label>Icon Size: ${iconSize}px</label>
            <input type="range" class="st-slider" id="st-icon-size" min="24" max="96" step="8" value="${iconSize}" />
          </div>
        </div>
      </div>
    `;
  }

  function renderStartup() {
    const current = loadSetting('startupApps', ['fileManager']);
    return `
      <div class="st-section active">
        <h2>Startup</h2>
        <div class="st-card">
          <div style="font-size:11px;color:#888;margin-bottom:8px;">Apps that launch when OCOS starts</div>
          ${startupApps.map(app => `
            <div class="st-startup-item">
              <label>${app.name}</label>
              <label class="st-toggle"><input type="checkbox" class="st-startup-check" data-id="${app.id}" ${current.includes(app.id) ? 'checked' : ''} /><span class="st-toggle-slider"></span></label>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderAbout() {
    return `
      <div class="st-section active">
        <h2>About</h2>
        <div class="st-card">
          <div class="st-about-logo">OCOS</div>
          <div class="st-about-info">
            <div>OCOS - Opencode Operating System</div>
            <div>Version 2.0.0</div>
            <div>Build: ${new Date().toISOString().split('T')[0]}</div>
            <div style="margin-top:12px;color:#666;">Built with ❤️ by the OCOS Team</div>
            <div style="color:#555;font-size:11px;margin-top:4px;">Powered by Electron + JavaScript</div>
          </div>
        </div>
      </div>
    `;
  }

  const sectionRenderers = {
    general: renderGeneral,
    wallpaper: renderWallpaper,
    theme: renderTheme,
    language: renderLanguage,
    sound: renderSound,
    shortcuts: renderShortcuts,
    desktop: renderDesktop,
    startup: renderStartup,
    about: renderAbout
  };

  function renderSection() {
    const container = document.querySelector('#st-content');
    if (!container) return;
    const renderer = sectionRenderers[activeSection];
    if (renderer) {
      container.innerHTML = renderer();
    }
  }

  function bindSectionEvents() {
    const root = document.querySelector('.st-root');
    if (!root) return;

    // Frosted glass
    const frosted = root.querySelector('#st-frosted');
    if (frosted) {
      frosted.addEventListener('change', (e) => {
        saveSetting('frostedGlass', e.target.checked);
        if (window.ThemeManager && window.ThemeManager.setFrostedGlass) {
          window.ThemeManager.setFrostedGlass(e.target.checked);
        }
      });
    }

    // Animations
    const anim = root.querySelector('#st-animations');
    if (anim) {
      anim.addEventListener('change', (e) => {
        saveSetting('animations', e.target.checked);
        document.body.style.setProperty('--disable-animations', e.target.checked ? 'none' : 'all');
      });
    }

    // Wallpapers
    root.querySelectorAll('.st-wallpaper-item').forEach(el => {
      el.addEventListener('click', () => {
        root.querySelectorAll('.st-wallpaper-item').forEach(i => i.style.borderColor = 'transparent');
        el.style.borderColor = '#6c6cf0';
        applyWallpaper({ name: el.dataset.wpName, color: el.dataset.wpColor });
      });
    });

    // Custom wallpaper
    const customBtn = root.querySelector('#st-custom-wallpaper');
    const fileInput = root.querySelector('#st-wallpaper-file');
    if (customBtn && fileInput) {
      customBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            applyWallpaper({ name: file.name, dataUrl: ev.target.result });
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // Dynamic wallpaper
    const dynWp = root.querySelector('#st-dynamic-wallpaper');
    if (dynWp) {
      dynWp.addEventListener('change', (e) => {
        saveSetting('dynamicWallpaper', e.target.checked);
      });
    }

    // Theme cards
    root.querySelectorAll('.st-theme-item').forEach(el => {
      el.addEventListener('click', () => {
        root.querySelectorAll('.st-theme-item').forEach(i => i.style.borderColor = 'transparent');
        el.style.borderColor = '#6c6cf0';
        applyTheme(el.dataset.theme);
      });
    });

    // Language radios
    root.querySelectorAll('input[name="st-lang"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) {
          saveSetting('lang', e.target.value);
          if (window.LANG && window.LANG.setLanguage) {
            window.LANG.setLanguage(e.target.value);
          }
        }
      });
    });

    // Sound enabled
    const soundEnabled = root.querySelector('#st-sound-enabled');
    if (soundEnabled) {
      soundEnabled.addEventListener('change', (e) => {
        saveSetting('soundEnabled', e.target.checked);
        if (window.SoundManager) {
          window.SoundManager.setEnabled(e.target.checked);
        }
      });
    }

    // Sound volume
    const soundVol = root.querySelector('#st-sound-volume');
    if (soundVol) {
      const volLabel = soundVol.previousElementSibling;
      soundVol.addEventListener('input', (e) => {
        const val = e.target.value;
        saveSetting('soundVolume', parseInt(val));
        if (volLabel) volLabel.textContent = 'Volume: ' + val + '%';
        if (window.SoundManager && window.SoundManager.setVolume) {
          window.SoundManager.setVolume(parseInt(val));
        }
      });
    }

    // Desktop count
    const desktopCount = root.querySelector('#st-desktop-count');
    if (desktopCount) {
      const label = desktopCount.previousElementSibling;
      desktopCount.addEventListener('input', (e) => {
        const val = e.target.value;
        saveSetting('desktopCount', parseInt(val));
        if (label) label.textContent = 'Virtual Desktops: ' + val;
      });
    }

    // Icon size
    const iconSize = root.querySelector('#st-icon-size');
    if (iconSize) {
      const label = iconSize.previousElementSibling;
      iconSize.addEventListener('input', (e) => {
        const val = e.target.value;
        saveSetting('iconSize', parseInt(val));
        if (label) label.textContent = 'Icon Size: ' + val + 'px';
      });
    }

    // Startup toggles
    root.querySelectorAll('.st-startup-check').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const current = loadSetting('startupApps', ['fileManager']);
        const id = e.target.dataset.id;
        if (e.target.checked) {
          if (!current.includes(id)) current.push(id);
        } else {
          const idx = current.indexOf(id);
          if (idx !== -1) current.splice(idx, 1);
        }
        saveSetting('startupApps', current);
      });
    });
  }

  function launch() {
    const content = buildContent();
    WindowManager.focusOrCreate(appId, LANG.getString('app.settings'), content, {
      width: 850, height: 600
    });

    setTimeout(() => {
      const root = document.querySelector('.st-root');
      if (!root) return;

      // Sidebar navigation
      root.querySelectorAll('.st-sidebar-item').forEach(el => {
        el.addEventListener('click', () => {
          root.querySelectorAll('.st-sidebar-item').forEach(i => i.classList.remove('active'));
          el.classList.add('active');
          activeSection = el.dataset.section;
          renderSection();
          bindSectionEvents();
        });
      });

      renderSection();
      bindSectionEvents();
    }, 50);
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
