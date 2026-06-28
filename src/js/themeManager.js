var ThemeManager = {
  _currentTheme: 'default',
  _currentWallpaper: null,
  _frostedGlass: true,

  _themes: ['default', 'light', 'ocean', 'forest', 'sunset', 'neon', 'lavender'],

  _builtinWallpapers: [
    { id: 'dark-cosmos', name: 'Dark Cosmos', value: 'radial-gradient(ellipse at top, #1a1a3e, #0a0a1a)' },
    { id: 'ocean', name: 'Ocean', value: 'linear-gradient(135deg, #0c4a6e, #0891b2)' },
    { id: 'sunset', name: 'Sunset', value: 'linear-gradient(135deg, #7c2d12, #d97706)' },
    { id: 'forest', name: 'Forest', value: 'linear-gradient(135deg, #064e3b, #059669)' },
    { id: 'aurora', name: 'Aurora', value: 'linear-gradient(135deg, #1e1b4b, #312e81, #1e3a5f)' },
    { id: 'minimal', name: 'Minimal', value: 'linear-gradient(135deg, #1a1a2e, #16213e)' },
    { id: 'cherry-blossom', name: 'Cherry Blossom', value: 'linear-gradient(135deg, #831843, #be185d, #f43f5e)' }
  ],

  init: function () {
    var savedTheme = localStorage.getItem('ocos_theme');
    if (savedTheme && this._themes.indexOf(savedTheme) !== -1) {
      this.setTheme(savedTheme);
    } else {
      this.setTheme('default');
    }

    var savedWallpaper = localStorage.getItem('ocos_wallpaper');
    if (savedWallpaper) {
      this.setWallpaper(savedWallpaper);
    }

    var glass = localStorage.getItem('ocos_frosted_glass');
    this._frostedGlass = glass !== 'false';
    this.setFrostedGlass(this._frostedGlass);
  },

  setTheme: function (themeId) {
    if (this._themes.indexOf(themeId) === -1) return;
    this._currentTheme = themeId;
    document.documentElement.setAttribute('data-theme', themeId);
    localStorage.setItem('ocos_theme', themeId);
    document.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: themeId } }));
  },

  getCurrentTheme: function () {
    return this._currentTheme;
  },

  setWallpaper: function (value) {
    this._currentWallpaper = value;
    var layer = document.getElementById('wallpaper-layer');
    if (layer) {
      layer.style.backgroundImage = value;
    }
    localStorage.setItem('ocos_wallpaper', value);
  },

  setFrostedGlass: function (enabled) {
    this._frostedGlass = !!enabled;
    document.documentElement.classList.toggle('frosted-glass', this._frostedGlass);
    localStorage.setItem('ocos_frosted_glass', this._frostedGlass);
  },

  getAvailableThemes: function () {
    return this._themes.map(function (id) {
      return { id: id, name: id.charAt(0).toUpperCase() + id.slice(1) };
    });
  },

  getAvailableWallpapers: function () {
    return this._builtinWallpapers;
  }
};

window.ThemeManager = ThemeManager;
