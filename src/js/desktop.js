var Desktop = {
  init: function () {
    if (window.ThemeManager) {
      window.ThemeManager.init();
    }

    this._createDefaultIcons();
    this._loadIconPositions();
    this._setupContextMenu();
    this._setupShutdown();
    this._setupOpencodeNotification();
    this._listenLanguageChanges();

    if (window.ocosAPI && window.ocosAPI.onEscapePressed) {
      var self = this;
      window.ocosAPI.onEscapePressed(function () {
        self._onEscape();
      });
    }

    window.apps = window.apps || {};
  },

  _defaultApps: [
    { id: 'fileManager' },
    { id: 'browser' },
    { id: 'settings' },
    { id: 'terminal' },
    { id: 'taskManager' },
    { id: 'calculator' },
    { id: 'calendar' },
    { id: 'appStore' },
    { id: 'paint' },
    { id: 'opencode' }
  ],

  _createDefaultIcons: function () {
    var container = document.getElementById('desktop-icons');
    if (!container) return;
    container.innerHTML = '';

    var self = this;
    this._defaultApps.forEach(function (app) {
      var icon = self._createIcon(app.id);
      container.appendChild(icon);
    });
  },

  _iconMap: {
    fileManager: 'File Manager.png',
    browser: 'Browser.png',
    settings: 'Settings.png',
    terminal: 'Terminal.png',
    taskManager: 'Task Manager.png',
    calculator: 'Calculator.png',
    calendar: 'Calendar.png',
    appStore: 'App Store.png',
    paint: 'Paint.png',
    opencode: 'opencode-mark.png'
  },

  _createIcon: function (appId, label) {
    var div = document.createElement('div');
    div.className = 'desktop-icon';
    div.dataset.appId = appId;

    var iconEl = document.createElement('div');
    iconEl.className = 'desktop-icon-icon';
    var iconFile = this._iconMap[appId] || 'icon.png';
    iconEl.innerHTML = '<img src="assets/logo/' + encodeURI(iconFile) + '" alt="" draggable="false" style="width:48px;height:48px;border-radius:8px;object-fit:cover;">';
    div.appendChild(iconEl);

    var labelEl = document.createElement('span');
    labelEl.className = 'desktop-icon-label';
    if (label) {
      labelEl.textContent = label;
    } else {
      labelEl.setAttribute('data-i18n', 'app.' + appId);
      labelEl.textContent = window.LANG && window.LANG.getString ? window.LANG.getString('app.' + appId) : (window.LANG && window.LANG['app.' + appId]) || appId;
    }
    div.appendChild(labelEl);

    var self = this;
    div.addEventListener('dblclick', function () {
      self._launchApp(appId);
    });

    this._makeDraggable(div, appId);

    return div;
  },

  _launchApp: function (appId) {
    if (window.apps && window.apps[appId] && typeof window.apps[appId].launch === 'function') {
      window.apps[appId].launch();
    }
  },

  _makeDraggable: function (iconEl, appId) {
    var offsetX, offsetY;
    var self = this;

    function onMouseDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      var rect = iconEl.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      iconEl.classList.add('dragging');
      iconEl.style.position = 'absolute';
      iconEl.style.zIndex = 10;

      function onMouseMove(ev) {
        var x = ev.clientX - offsetX;
        var y = ev.clientY - offsetY;
        iconEl.style.left = Math.max(0, x) + 'px';
        iconEl.style.top = Math.max(0, y) + 'px';
      }

      function onMouseUp() {
        iconEl.classList.remove('dragging');
        iconEl.style.zIndex = '';
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        self._saveIconPosition(appId, iconEl.style.left, iconEl.style.top);
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }

    iconEl.addEventListener('mousedown', onMouseDown);
  },

  _saveIconPosition: function (appId, left, top) {
    var positions = JSON.parse(localStorage.getItem('ocos_desktop_icons') || '{}');
    positions[appId] = { left: left, top: top };
    localStorage.setItem('ocos_desktop_icons', JSON.stringify(positions));
  },

  _loadIconPositions: function () {
    var positions = JSON.parse(localStorage.getItem('ocos_desktop_icons') || '{}');
    var container = document.getElementById('desktop-icons');
    if (!container) return;
    var icons = container.querySelectorAll('.desktop-icon');
    for (var i = 0; i < icons.length; i++) {
      var icon = icons[i];
      var appId = icon.dataset.appId;
      var pos = positions[appId];
      if (pos) {
        icon.style.position = 'absolute';
        icon.style.left = pos.left;
        icon.style.top = pos.top;
      }
    }
  },

  _setupContextMenu: function () {
    var menu = document.getElementById('context-menu');
    if (!menu) return;

    var self = this;

    document.addEventListener('contextmenu', function (e) {
      var desktop = document.getElementById('desktop-icons');
      if (desktop && desktop.contains(e.target)) {
        e.preventDefault();
        var x = e.clientX;
        var y = e.clientY;
        var menuW = menu.offsetWidth || 180;
        var menuH = menu.offsetHeight || 240;
        if (x + menuW > window.innerWidth) x = window.innerWidth - menuW - 10;
        if (y + menuH > window.innerHeight) y = window.innerHeight - menuH - 10;
        if (x < 10) x = 10;
        if (y < 10) y = 10;
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';
        menu.style.display = '';
      }
    });

    menu.addEventListener('click', function (e) {
      var item = e.target.closest('.context-item');
      if (!item) return;
      var action = item.dataset.action;
      menu.style.display = 'none';
      self._handleContextAction(action);
    });

    document.addEventListener('click', function (e) {
      if (menu.style.display !== 'none' && !menu.contains(e.target)) {
        menu.style.display = 'none';
      }
    });
  },

  _handleContextAction: function (action) {
    switch (action) {
      case 'refresh':
        this._refreshIcons();
        break;
      case 'newFolder':
        this._createFolder();
        break;
      case 'wallpaper':
        this._launchApp('settings');
        break;
      case 'display':
        this._launchApp('settings');
        break;
      case 'widgets':
        this._toggleWidgets();
        break;
      case 'sortBy':
        this._sortIcons();
        break;
      case 'paste':
        break;
      case 'properties':
        this._showProperties();
        break;
    }
  },

  _refreshIcons: function () {
    var container = document.getElementById('desktop-icons');
    if (!container) return;
    var icons = container.querySelectorAll('.desktop-icon');
    for (var i = 0; i < icons.length; i++) {
      var icon = icons[i];
      icon.style.position = '';
      icon.style.left = '';
      icon.style.top = '';
    }
    localStorage.removeItem('ocos_desktop_icons');
  },

  _createFolder: function () {
    var container = document.getElementById('desktop-icons');
    if (!container) return;
    var folderId = 'folder-' + Date.now();
    var label = getString ? getString('desktop.newFolder') : (window.LANG && window.LANG['desktop.newFolder']) || 'New Folder';
    var icon = this._createIcon(folderId, label);
    container.appendChild(icon);
  },

  _toggleWidgets: function () {
    var panel = document.getElementById('widgets-panel');
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? '' : 'none';
    }
  },

  _sortIcons: function () {
    var container = document.getElementById('desktop-icons');
    if (!container) return;
    var icons = Array.prototype.slice.call(container.querySelectorAll('.desktop-icon'));
    icons.sort(function (a, b) {
      var labelA = (a.querySelector('.desktop-icon-label') || {}).textContent || '';
      var labelB = (b.querySelector('.desktop-icon-label') || {}).textContent || '';
      return labelA.localeCompare(labelB);
    });
    for (var i = 0; i < icons.length; i++) {
      icons[i].style.position = '';
      icons[i].style.left = '';
      icons[i].style.top = '';
      container.appendChild(icons[i]);
    }
    localStorage.removeItem('ocos_desktop_icons');
  },

  _showProperties: function () {
    var info = 'OCOS v1.0.0\nOpencode Operating System\n\nElectron-based pseudo OS';
    if (window.LANG && window.LANG['desktop.propertiesInfo']) {
      info = window.LANG['desktop.propertiesInfo'];
    }
    alert(info);
  },

  _setupShutdown: function () {
    var overlay = document.getElementById('shutdown-overlay');
    var confirmBtn = document.getElementById('shutdown-confirm');
    var cancelBtn = document.getElementById('shutdown-cancel');

    if (confirmBtn) {
      confirmBtn.addEventListener('click', function () {
        if (window.ocosAPI && window.ocosAPI.quitApp) {
          window.ocosAPI.quitApp();
        }
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        overlay.style.display = 'none';
      });
    }

    if (window.ocosAPI && window.ocosAPI.onConfirmShutdown) {
      window.ocosAPI.onConfirmShutdown(function () {
        overlay.style.display = '';
      });
    }
  },

  _setupOpencodeNotification: function () {
    var notif = document.getElementById('opencode-notification');
    if (!notif) return;

    var self = this;

    if (window.ocosAPI && window.ocosAPI.onOpencodeStatus) {
      window.ocosAPI.onOpencodeStatus(function (data) {
        if (data && data.installed) {
          notif.style.display = 'none';
          if (window.ocosAPI && window.ocosAPI.launchOpencode) {
            window.ocosAPI.launchOpencode();
          }
        } else {
          notif.style.display = '';
        }
      });
    }

    var laterBtn = document.getElementById('opencode-later');
    if (laterBtn) {
      laterBtn.addEventListener('click', function () {
        notif.style.display = 'none';
      });
    }

    var guideBtn = document.getElementById('opencode-guide');
    if (guideBtn) {
      guideBtn.addEventListener('click', function () {
        window.open('https://opencode.ai/install', '_blank');
        notif.style.display = 'none';
      });
    }
  },

  _listenLanguageChanges: function () {
    var self = this;
    document.addEventListener('language-changed', function () {
      self._reloadIconLabels();
    });
  },

  _reloadIconLabels: function () {
    var icons = document.querySelectorAll('#desktop-icons .desktop-icon');
    for (var i = 0; i < icons.length; i++) {
      var icon = icons[i];
      var appId = icon.dataset.appId;
      if (!appId) continue;
      var labelEl = icon.querySelector('.desktop-icon-label');
      if (!labelEl) continue;
      var key = labelEl.getAttribute('data-i18n');
      if (key) {
        var val = window.LANG && window.LANG.getString ? window.LANG.getString(key) : (window.LANG && window.LANG[key]) || key;
        labelEl.textContent = val;
      }
    }
  },

  _onEscape: function () {
    var startMenu = document.getElementById('start-menu');
    if (startMenu && startMenu.style.display !== 'none') {
      startMenu.style.display = 'none';
      return;
    }

    var ctxMenu = document.getElementById('context-menu');
    if (ctxMenu && ctxMenu.style.display !== 'none') {
      ctxMenu.style.display = 'none';
      return;
    }

    var notifPanel = document.getElementById('notification-panel');
    if (notifPanel && notifPanel.style.display !== 'none') {
      notifPanel.style.display = 'none';
    }
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Desktop.init();
});

window.Desktop = Desktop;
