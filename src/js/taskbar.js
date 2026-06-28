var Taskbar = {
  _appButtons: {},

  init: function () {
    this._updateClock();
    setInterval(this._updateClock.bind(this), 1000);

    var startBtn = document.getElementById('start-btn');
    var startMenu = document.getElementById('start-menu');

    if (startBtn && startMenu) {
      startBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = startMenu.style.display !== 'none';
        if (isOpen) {
          startMenu.classList.remove('slide-up');
          startMenu.classList.add('slide-down');
          setTimeout(function () {
            startMenu.style.display = 'none';
          }, 200);
        } else {
          startMenu.style.display = '';
          startMenu.classList.remove('slide-down');
          startMenu.classList.add('slide-up');
          if (window.SoundManager) {
            window.SoundManager.play('click');
          }
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (startMenu && startMenu.style.display !== 'none') {
        if (!startMenu.contains(e.target) && e.target !== startBtn && !startBtn.contains(e.target)) {
          startMenu.classList.remove('slide-up');
          startMenu.classList.add('slide-down');
          setTimeout(function () {
            startMenu.style.display = 'none';
          }, 200);
        }
      }
    });

    document.addEventListener('window-created', this._onAppOpen.bind(this));
    document.addEventListener('window-closed', this._onAppClose.bind(this));
    document.addEventListener('window-focused', this._onAppFocus.bind(this));

    var searchEl = document.getElementById('taskbar-search');
    if (searchEl) {
      searchEl.addEventListener('click', function () {
        this.classList.add('expanded');
        var input = this.querySelector('input');
        if (!input) {
          input = document.createElement('input');
          input.type = 'text';
          input.placeholder = window.LANG && window.LANG['taskbar.searchPlaceholder'] || 'Search...';
          input.className = 'taskbar-search-input';
          this.appendChild(input);
        }
        input.focus();
      });
    }

    var vdPrev = document.getElementById('vd-prev');
    var vdNext = document.getElementById('vd-next');
    var vdAdd = document.getElementById('vd-add');

    if (vdPrev) {
      vdPrev.addEventListener('click', function () {
        var cur = window.VirtualDesktopManager.getCurrentDesktop();
        if (cur > 0) {
          window.VirtualDesktopManager.switchTo(cur - 1);
        }
      });
    }

    if (vdNext) {
      vdNext.addEventListener('click', function () {
        var cur = window.VirtualDesktopManager.getCurrentDesktop();
        var count = window.VirtualDesktopManager.getDesktopCount();
        if (cur < count - 1) {
          window.VirtualDesktopManager.switchTo(cur + 1);
        }
      });
    }

    if (vdAdd) {
      vdAdd.addEventListener('click', function () {
        window.VirtualDesktopManager.addDesktop();
      });
    }

    document.addEventListener('desktop-switched', this._updateIndicators.bind(this));
    document.addEventListener('desktop-added', this._updateIndicators.bind(this));
    document.addEventListener('desktop-removed', this._updateIndicators.bind(this));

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
        trayLang.textContent = next.toUpperCase();
      });

      var lang = localStorage.getItem('ocos_lang') || 'en';
      trayLang.textContent = lang.toUpperCase();
    }

    var trayNotif = document.getElementById('tray-notifications');
    var notifPanel = document.getElementById('notification-panel');
    if (trayNotif && notifPanel) {
      trayNotif.addEventListener('click', function (e) {
        e.stopPropagation();
        notifPanel.style.display = notifPanel.style.display === 'none' ? '' : 'none';
      });
    }

    var clockEl = document.getElementById('taskbar-clock');
    var calendarPopup = document.getElementById('calendar-popup');
    if (clockEl && calendarPopup) {
      clockEl.addEventListener('click', function (e) {
        e.stopPropagation();
        var isHidden = calendarPopup.style.display === 'none' || calendarPopup.style.display === '';
        calendarPopup.style.display = isHidden ? '' : 'none';
      });
    }

    document.addEventListener('click', function () {
      if (calendarPopup) calendarPopup.style.display = 'none';
      if (notifPanel) notifPanel.style.display = 'none';
    });
  },

  _updateClock: function () {
    var now = new Date();
    var timeEl = document.getElementById('clock-time');
    var dateEl = document.getElementById('clock-date');
    if (timeEl) {
      var hh = String(now.getHours()).padStart(2, '0');
      var mm = String(now.getMinutes()).padStart(2, '0');
      timeEl.textContent = hh + ':' + mm;
    }
    if (dateEl) {
      var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dateEl.textContent = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + String(now.getDate()).padStart(2, '0');
    }
  },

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

  _updateIndicators: function () {
    var container = document.getElementById('vd-indicators');
    if (!container) return;
    container.innerHTML = '';
    var count = window.VirtualDesktopManager.getDesktopCount();
    var current = window.VirtualDesktopManager.getCurrentDesktop();
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      dot.className = 'desktop-dot' + (i === current ? ' active' : '');
      (function (idx) {
        dot.addEventListener('click', function () {
          window.VirtualDesktopManager.switchTo(idx);
        });
      }(i));
      container.appendChild(dot);
    }
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Taskbar.init();
});

window.Taskbar = Taskbar;
