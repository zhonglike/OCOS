var Taskbar = {
  _appButtons: {},

  init: function () {
    this._updateClock();
    setInterval(this._updateClock.bind(this), 1000);

    this._setupStartButton();
    this._setupSearch();
    this._setupTray();
    this._setupClock();

    document.addEventListener('window-created', this._onAppOpen.bind(this));
    document.addEventListener('window-closed', this._onAppClose.bind(this));
    document.addEventListener('window-focused', this._onAppFocus.bind(this));

    document.addEventListener('desktop-switched', this._updateIndicators.bind(this));

    var lang = localStorage.getItem('ocos_lang') || 'en';
    var trayLang = document.getElementById('tray-lang');
    if (trayLang) trayLang.textContent = lang.toUpperCase();

    document.addEventListener('language-changed', function (e) {
      var el = document.getElementById('tray-lang');
      if (el) el.textContent = (e.detail.lang || 'en').toUpperCase();
    });
  },

  /* ---- Start button + menu ---- */
  _setupStartButton: function () {
    var btn = document.getElementById('start-btn');
    var menu = document.getElementById('start-menu');
    if (!btn || !menu) return;

    var self = this;

    function closeMenu() {
      menu.classList.remove('active');
      btn.classList.remove('open');
      setTimeout(function () {
        if (!menu.classList.contains('active')) {
          menu.style.display = 'none';
        }
      }, 200);
    }

    function openMenu() {
      menu.style.display = '';
      requestAnimationFrame(function () {
        menu.classList.add('active');
        btn.classList.add('open');
      });
      if (window.SoundManager) {
        window.SoundManager.play('click');
      }
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (menu.classList.contains('active')) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener('click', function (e) {
      if (menu.classList.contains('active') &&
          !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
        closeMenu();
      }
    });

    var selfLocal = this;
    menu.querySelectorAll('.start-app-item').forEach(function (item) {
      item.addEventListener('click', function () {
        var appId = this.dataset.app;
        if (appId && window.apps && window.apps[appId] && window.apps[appId].launch) {
          window.apps[appId].launch();
        }
        closeMenu();
      });
    });

    document.getElementById('start-settings').addEventListener('click', function () {
      if (window.apps && window.apps.settings && window.apps.settings.launch) {
        window.apps.settings.launch();
      }
      closeMenu();
    });

    document.getElementById('start-shutdown').addEventListener('click', function () {
      closeMenu();
      var overlay = document.getElementById('shutdown-overlay');
      if (overlay) overlay.style.display = '';
    });
  },

  /* ---- Search ---- */
  _setupSearch: function () {
    var searchEl = document.getElementById('tb-search');
    if (!searchEl) return;
    searchEl.addEventListener('click', function () {
      if (this.classList.contains('expanded')) return;
      this.classList.add('expanded');
      var input = this.querySelector('input');
      if (!input) {
        input = document.createElement('input');
        input.type = 'text';
        input.placeholder = window.LANG && (window.LANG['taskbar.searchPlaceholder'] || window.LANG['taskbar.search']) || 'Search...';
        input.className = 'tb-search-input';
        this.appendChild(input);
      }
      input.focus();
    });
  },

  /* ---- Tray ---- */
  _setupTray: function () {
    var trayOpencode = document.getElementById('tray-opencode');
    if (trayOpencode) {
      trayOpencode.addEventListener('click', function () {
        if (window.ocosAPI && window.ocosAPI.launchOpencode) {
          window.ocosAPI.launchOpencode();
        }
      });
    }

    var trayLang = document.getElementById('tray-lang');
    if (trayLang) {
      trayLang.addEventListener('click', function () {
        var current = localStorage.getItem('ocos_lang') || 'en';
        var next = current === 'en' ? 'zh' : 'en';
        if (window.setLanguage) {
          window.setLanguage(next);
        }
      });
    }

    var trayNotif = document.getElementById('tray-notifications');
    var notifPanel = document.getElementById('notification-panel');
    if (trayNotif && notifPanel) {
      trayNotif.addEventListener('click', function (e) {
        e.stopPropagation();
        notifPanel.style.display = notifPanel.style.display === 'none' ? '' : 'none';
      });
    }

    document.addEventListener('click', function () {
      var np = document.getElementById('notification-panel');
      if (np) np.style.display = 'none';
    });
  },

  /* ---- Clock ---- */
  _setupClock: function () {
    var clockEl = document.getElementById('tb-clock');
    var calendarPopup = document.getElementById('calendar-popup');
    if (clockEl && calendarPopup) {
      clockEl.addEventListener('click', function (e) {
        e.stopPropagation();
        var isHidden = calendarPopup.style.display === 'none' || calendarPopup.style.display === '';
        calendarPopup.style.display = isHidden ? '' : 'none';
      });
    }

    document.addEventListener('click', function () {
      var cp = document.getElementById('calendar-popup');
      if (cp) cp.style.display = 'none';
    });
  },

  /* ---- App buttons ---- */
  _onAppOpen: function (e) {
    var detail = e.detail;
    var id = detail.id;
    var appId = detail.appId;
    var title = detail.title || appId;

    if (this._appButtons[id]) return;

    var btn = document.createElement('button');
    btn.className = 'taskbar-app-btn';
    btn.dataset.windowId = id;
    btn.dataset.appId = appId;
    btn.textContent = title;
    btn.title = title;

    var self = this;
    btn.addEventListener('click', function () {
      var winData = window.WindowManager.getWindowData(id);
      if (winData) {
        if (winData.minimized) {
          window.WindowManager.minimizeWindow(id);
        } else {
          window.WindowManager.focusWindow(id);
        }
      }
    });

    btn.addEventListener('mouseenter', function (e) {
      self._showPreview(e, id, title);
    });

    btn.addEventListener('mouseleave', function () {
      self._hidePreview();
    });

    var container = document.getElementById('taskbar-apps');
    if (container) {
      container.appendChild(btn);
    }

    this._appButtons[id] = btn;
  },

  _onAppClose: function (e) {
    var id = e.detail.id;
    var btn = this._appButtons[id];
    if (btn && btn.parentNode) {
      btn.parentNode.removeChild(btn);
    }
    delete this._appButtons[id];
    this._hidePreview();
  },

  _onAppFocus: function (e) {
    var id = e.detail.id;
    for (var key in this._appButtons) {
      if (this._appButtons.hasOwnProperty(key)) {
        var btn = this._appButtons[key];
        if (btn) {
          btn.classList.toggle('active', key === id);
        }
      }
    }
  },

  /* ---- Window preview on hover ---- */
  _showPreview: function (e, windowId, title) {
    var preview = document.getElementById('window-preview');
    if (!preview) return;

    var titleEl = preview.querySelector('.wp-title');
    if (titleEl) titleEl.textContent = title;

    var contentEl = preview.querySelector('.wp-content');
    if (contentEl) {
      var winData = window.WindowManager.getWindowData(windowId);
      if (winData && winData.element) {
        contentEl.textContent = title;
      } else {
        contentEl.textContent = title;
      }
    }

    var btnRect = e.target.getBoundingClientRect();
    var previewTop = btnRect.top + btnRect.height / 2 - 80;
    previewTop = Math.max(8, Math.min(previewTop, window.innerHeight - 168));

    preview.style.top = previewTop + 'px';
    preview.classList.add('visible');
    preview.style.display = '';
  },

  _hidePreview: function () {
    var preview = document.getElementById('window-preview');
    if (!preview) return;
    preview.classList.remove('visible');
    preview.style.display = 'none';
  },

  /* ---- Clock ---- */
  _updateClock: function () {
    var now = new Date();
    var timeEl = document.getElementById('clock-time');
    var dateEl = document.getElementById('clock-date');
    if (timeEl) {
      timeEl.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    }
    if (dateEl) {
      var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dateEl.textContent = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + String(now.getDate()).padStart(2, '0');
    }
  },

  /* ---- VD indicators ---- */
  _updateIndicators: function () {
    var container = document.getElementById('vd-indicators');
    if (!container) return;
    container.innerHTML = '';
    var count = window.VirtualDesktopManager ? window.VirtualDesktopManager.getDesktopCount() : 1;
    var current = window.VirtualDesktopManager ? window.VirtualDesktopManager.getCurrentDesktop() : 0;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      dot.className = 'desktop-dot' + (i === current ? ' active' : '');
      (function (idx) {
        dot.addEventListener('click', function () {
          if (window.VirtualDesktopManager) {
            window.VirtualDesktopManager.switchTo(idx);
          }
        });
      }(i));
      container.appendChild(dot);
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Taskbar.init();
});

window.Taskbar = Taskbar;