var WindowManager = {
  _windows: {},
  _windowIds: [],
  _zIndex: 100,
  _nextId: 1,
  _cascadeX: 40,
  _cascadeY: 40,
  _defaultWidth: 800,
  _defaultHeight: 600,

  init: function () {
    this._windows = {};
    this._windowIds = [];
    this._zIndex = 100;
    this._nextId = 1;
    this._cascadeX = 60;
    this._cascadeY = 60;
    this._cascadeStep = 40;
  },

  focusOrCreate: function (appId, title, contentHTML, options) {
    var existing = this.getWindowsByApp(appId);
    if (existing.length > 0) {
      this.focusWindow(existing[0]);
      return existing[0];
    }
    return this.createWindow(appId, title, contentHTML, options);
  },

  createWindow: function (appId, title, contentHTML, options) {
    options = options || {};
    var id = 'win-' + (this._nextId++);
    var width = options.width || this._defaultWidth;
    var height = options.height || this._defaultHeight;
    var minWidth = options.minWidth || 240;
    var minHeight = options.minHeight || 160;
    var icon = options.icon || '';
    var resizable = options.resizable !== false;
    var maximizable = options.maximizable !== false;

    var screenW = window.innerWidth;
    var screenH = window.innerHeight;
    var maxTaskbarHeight = 48;

    var left = this._cascadeX;
    var top = this._cascadeY;

    if (left + width > screenW - 20) {
      left = Math.max(20, screenW - width - 20);
    }
    if (top + height > screenH - maxTaskbarHeight - 20) {
      top = Math.max(20, screenH - height - maxTaskbarHeight - 20);
    }

    this._cascadeX += this._cascadeStep;
    this._cascadeY += this._cascadeStep;
    if (this._cascadeX + width > screenW - 80) {
      this._cascadeX = 60;
    }
    if (this._cascadeY + height > screenH - maxTaskbarHeight - 80) {
      this._cascadeY = 60;
    }

    if (left < 10) left = 10;
    if (top < 10) top = 10;

    var win = document.createElement('div');
    win.className = 'app-window';
    win.dataset.windowId = id;
    win.dataset.appId = appId;
    win.style.width = width + 'px';
    win.style.height = height + 'px';
    win.style.left = left + 'px';
    win.style.top = top + 'px';
    win.style.zIndex = this._zIndex++;

    var minimized = false;
    var maximized = false;
    var prevBounds = null;

    var headerEl = document.createElement('div');
    headerEl.className = 'app-window-header';

    var dragRegion = document.createElement('div');
    dragRegion.className = 'win-drag';
    headerEl.appendChild(dragRegion);

    var titleEl = document.createElement('div');
    titleEl.className = 'win-title';

    if (icon) {
      var iconEl = document.createElement('span');
      iconEl.className = 'win-title-icon';
      iconEl.innerHTML = icon;
      titleEl.appendChild(iconEl);
    }

    var titleText = document.createElement('span');
    titleText.className = 'win-title-text';
    titleText.textContent = title;
    titleEl.appendChild(titleText);

    headerEl.appendChild(titleEl);

    var controlsEl = document.createElement('div');
    controlsEl.className = 'win-controls';

    var minBtn = document.createElement('button');
    minBtn.className = 'win-btn minimize';
    minBtn.textContent = '\u2500';
    minBtn.title = 'Minimize';
    controlsEl.appendChild(minBtn);

    var maxBtn = document.createElement('button');
    maxBtn.className = 'win-btn maximize';
    maxBtn.textContent = '\u25A1';
    maxBtn.title = 'Maximize';
    controlsEl.appendChild(maxBtn);

    var closeBtn = document.createElement('button');
    closeBtn.className = 'win-btn close';
    closeBtn.textContent = '\u2715';
    closeBtn.title = 'Close';
    controlsEl.appendChild(closeBtn);

    headerEl.appendChild(controlsEl);

    var contentEl = document.createElement('div');
    contentEl.className = 'app-window-content';
    contentEl.innerHTML = contentHTML;

    win.appendChild(headerEl);
    win.appendChild(contentEl);

    if (resizable) {
      this._createResizeHandles(win, minWidth, minHeight);
    }

    var desktopContainer = null;
    if (window.VirtualDesktopManager) {
      desktopContainer = window.VirtualDesktopManager.getCurrentDesktopElement();
    }
    if (!desktopContainer) {
      desktopContainer = document.getElementById('desktop-windows');
    }
    if (desktopContainer) {
      desktopContainer.appendChild(win);
    }

    this._windows[id] = {
      element: win,
      appId: appId,
      title: title,
      header: headerEl,
      content: contentEl,
      minWidth: minWidth,
      minHeight: minHeight,
      resizable: resizable,
      maximizable: maximizable,
      minimized: false,
      maximized: false,
      prevBounds: null,
      closeBtn: closeBtn,
      maxBtn: maxBtn,
      minBtn: minBtn
    };
    this._windowIds.push(id);

    this._setupDrag(win, headerEl, dragRegion);
    this._setupControls(id);

    this.focusWindow(id);

    if (window.SoundManager) {
      window.SoundManager.play('open');
    }

    document.dispatchEvent(new CustomEvent('window-created', {
      detail: { id: id, appId: appId, title: title }
    }));

    return id;
  },

  closeWindow: function (id) {
    var w = this._windows[id];
    if (!w) return;
    var win = w.element;

    if (window.SoundManager) {
      window.SoundManager.play('close');
    }

    win.classList.add('closing');

    var self = this;
    setTimeout(function () {
      if (win.parentNode) {
        win.parentNode.removeChild(win);
      }
      delete self._windows[id];
      var idx = self._windowIds.indexOf(id);
      if (idx !== -1) {
        self._windowIds.splice(idx, 1);
      }
      document.dispatchEvent(new CustomEvent('window-closed', {
        detail: { id: id, appId: w.appId }
      }));
    }, 200);
  },

  minimizeWindow: function (id) {
    var w = this._windows[id];
    if (!w) return;
    var win = w.element;

    if (w.maximized) {
      this._restoreWindow(id);
    }

    w.minimized = !w.minimized;

    if (w.minimized) {
      win.classList.add('minimized');
    } else {
      win.classList.remove('minimized');
      this.focusWindow(id);
    }

    document.dispatchEvent(new CustomEvent('window-minimized', {
      detail: { id: id, appId: w.appId, minimized: w.minimized }
    }));
  },

  maximizeWindow: function (id) {
    var w = this._windows[id];
    if (!w || !w.maximizable) return;
    var win = w.element;

    if (w.maximized) {
      this._restoreWindow(id);
    } else {
      if (w.minimized) {
        w.minimized = false;
        win.classList.remove('minimized');
      }
      w.prevBounds = {
        width: win.style.width,
        height: win.style.height,
        left: win.style.left,
        top: win.style.top
      };
      w.maximized = true;
      win.classList.add('maximized');
      this.focusWindow(id);
    }

    document.dispatchEvent(new CustomEvent('window-maximized', {
      detail: { id: id, appId: w.appId, maximized: w.maximized }
    }));
  },

  _restoreWindow: function (id) {
    var w = this._windows[id];
    if (!w) return;
    var win = w.element;
    if (!w.maximized) return;

    win.classList.remove('maximized');
    if (w.prevBounds) {
      win.style.width = w.prevBounds.width;
      win.style.height = w.prevBounds.height;
      win.style.left = w.prevBounds.left;
      win.style.top = w.prevBounds.top;
    }
    w.maximized = false;
    w.prevBounds = null;
  },

  focusWindow: function (id) {
    var w = this._windows[id];
    if (!w) return;
    var win = w.element;

    if (w.minimized) {
      w.minimized = false;
      win.classList.remove('minimized');
    }

    var self = this;
    this._windowIds.forEach(function (wid) {
      var wdata = self._windows[wid];
      if (wdata) {
        wdata.element.classList.remove('focused');
      }
    });

    win.style.zIndex = this._zIndex++;
    win.classList.add('focused');

    document.dispatchEvent(new CustomEvent('window-focused', {
      detail: { id: id, appId: w.appId }
    }));
  },

  getWindow: function (id) {
    var w = this._windows[id];
    return w ? w.element : null;
  },

  getWindowData: function (id) {
    return this._windows[id] || null;
  },

  getWindowsByApp: function (appId) {
    var result = [];
    var self = this;
    this._windowIds.forEach(function (id) {
      var w = self._windows[id];
      if (w && w.appId === appId) {
        result.push(id);
      }
    });
    return result;
  },

  getOpenCount: function () {
    return this._windowIds.length;
  },

  getWindows: function () {
    return this._windows;
  },

  _createResizeHandles: function (win, minWidth, minHeight) {
    var corners = ['nw', 'ne', 'sw', 'se'];
    var edges = ['n', 's', 'e', 'w'];
    var self = this;

    corners.forEach(function (dir) {
      var handle = document.createElement('div');
      handle.className = 'resize-handle ' + dir;
      win.appendChild(handle);
      self._setupResize(win, handle, dir, minWidth, minHeight);
    });

    edges.forEach(function (dir) {
      var handle = document.createElement('div');
      handle.className = 'resize-handle ' + dir;
      win.appendChild(handle);
      self._setupResize(win, handle, dir, minWidth, minHeight);
    });
  },

  _setupResize: function (win, handle, dir, minWidth, minHeight) {
    var self = this;
    var startX, startY, startW, startH, startL, startT;

    function onMouseDown(e) {
      e.preventDefault();
      e.stopPropagation();
      startX = e.clientX;
      startY = e.clientY;
      startW = win.offsetWidth;
      startH = win.offsetHeight;
      startL = win.offsetLeft;
      startT = win.offsetTop;

      self.focusWindow(win.dataset.windowId);

      function onMouseMove(ev) {
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        var newW = startW;
        var newH = startH;
        var newL = startL;
        var newT = startT;

        if (dir.indexOf('e') !== -1) {
          newW = Math.max(minWidth, startW + dx);
        }
        if (dir.indexOf('w') !== -1) {
          newW = Math.max(minWidth, startW - dx);
          newL = startL + (startW - newW);
        }
        if (dir.indexOf('s') !== -1) {
          newH = Math.max(minHeight, startH + dy);
        }
        if (dir.indexOf('n') !== -1) {
          newH = Math.max(minHeight, startH - dy);
          newT = startT + (startH - newH);
        }

        win.style.width = newW + 'px';
        win.style.height = newH + 'px';
        win.style.left = newL + 'px';
        win.style.top = newT + 'px';
      }

      function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }

    handle.addEventListener('mousedown', onMouseDown);
  },

  _setupDrag: function (win, header, dragRegion) {
    var self = this;
    var startX, startY, startL, startT;

    function onMouseDown(e) {
      if (e.target.closest('.win-controls')) return;

      var w = self._windows[win.dataset.windowId];
      if (w && w.maximized) return;

      self.focusWindow(win.dataset.windowId);
      startX = e.clientX;
      startY = e.clientY;
      startL = win.offsetLeft;
      startT = win.offsetTop;

      function onMouseMove(ev) {
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        win.style.left = (startL + dx) + 'px';
        win.style.top = (startT + dy) + 'px';
      }

      function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }

    dragRegion.addEventListener('mousedown', onMouseDown);
  },

  _setupControls: function (id) {
    var w = this._windows[id];
    if (!w) return;
    var self = this;

    w.closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      self.closeWindow(id);
    });

    w.maxBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      self.maximizeWindow(id);
    });

    w.minBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      self.minimizeWindow(id);
    });
  }
};

window.WindowManager = WindowManager;
