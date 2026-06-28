var VirtualDesktopManager = {
  _desktops: [],
  _current: 0,

  init: function () {
    this._desktops = [];
    var container = document.getElementById('desktop-windows');
    if (!container) {
      console.error('VirtualDesktopManager: #desktop-windows not found');
      return;
    }
    var desktop = document.createElement('div');
    desktop.className = 'desktop-view';
    desktop.dataset.desktopIndex = '0';
    container.appendChild(desktop);
    this._desktops.push(desktop);
    this._current = 0;
    this._render();
  },

  addDesktop: function () {
    if (this._desktops.length >= 4) return null;
    var container = document.getElementById('desktop-windows');
    if (!container) return null;
    var desktop = document.createElement('div');
    desktop.className = 'desktop-view';
    desktop.dataset.desktopIndex = String(this._desktops.length);
    container.appendChild(desktop);
    this._desktops.push(desktop);
    this._render();
    document.dispatchEvent(new CustomEvent('desktop-added', { detail: { index: this._desktops.length - 1 } }));
    return this._desktops.length - 1;
  },

  removeDesktop: function (index) {
    if (this._desktops.length <= 1) return;
    if (index < 0 || index >= this._desktops.length) return;
    var desktop = this._desktops[index];
    if (desktop && desktop.parentNode) {
      desktop.parentNode.removeChild(desktop);
    }
    this._desktops.splice(index, 1);
    if (this._current >= this._desktops.length) {
      this._current = this._desktops.length - 1;
    } else if (this._current === index && index > 0) {
      this._current = Math.min(index, this._desktops.length - 1);
    }
    this._render();
    document.dispatchEvent(new CustomEvent('desktop-removed', { detail: { index: index } }));
  },

  switchTo: function (index) {
    if (index < 0 || index >= this._desktops.length) return;
    if (index === this._current) return;
    var prev = this._current;
    this._current = index;
    this._render();
    document.dispatchEvent(new CustomEvent('desktop-switched', { detail: { from: prev, to: index } }));
  },

  getCurrentDesktop: function () {
    return this._current;
  },

  getDesktopCount: function () {
    return this._desktops.length;
  },

  getDesktopElement: function (index) {
    if (index < 0 || index >= this._desktops.length) return null;
    return this._desktops[index];
  },

  getCurrentDesktopElement: function () {
    return this._desktops[this._current] || null;
  },

  _render: function () {
    var container = document.getElementById('desktop-windows');
    if (!container) return;

    for (var i = 0; i < this._desktops.length; i++) {
      var desktop = this._desktops[i];
      if (!desktop) continue;
      if (i === this._current) {
        desktop.style.display = '';
        desktop.style.visibility = 'visible';
        desktop.style.pointerEvents = 'auto';
      } else {
        desktop.style.display = 'none';
        desktop.style.visibility = 'hidden';
        desktop.style.pointerEvents = 'none';
      }
    }

    var indicatorsContainer = document.getElementById('vd-indicators');
    if (indicatorsContainer) {
      indicatorsContainer.innerHTML = '';
      for (var j = 0; j < this._desktops.length; j++) {
        var dot = document.createElement('span');
        dot.className = 'desktop-dot' + (j === this._current ? ' active' : '');
        dot.title = 'Desktop ' + (j + 1);
        dot.addEventListener('click', this._onDotClick.bind(this, j));
        indicatorsContainer.appendChild(dot);
      }
    }
  },

  _onDotClick: function (index) {
    this.switchTo(index);
  }
};

window.VirtualDesktopManager = VirtualDesktopManager;
