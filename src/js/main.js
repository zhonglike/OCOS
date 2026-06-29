(function() {
  'use strict';

  const APP = {
    currentScreen: 'splash',
    init() {
      this.setupSplash();
    },

    setupSplash() {
      const splash = document.getElementById('splash-screen');
      const progressBar = splash.querySelector('.splash-progress-bar');
      const statusText = splash.querySelector('.splash-status');
      let progress = 0;

      const messages = {
        en: ['Initializing kernel...', 'Loading drivers...', 'Starting services...', 'Preparing desktop...', 'Ready!'],
        zh: ['正在初始化内核...', '加载驱动中...', '启动服务...', '准备桌面...', '就绪！']
      };

      const interval = setInterval(() => {
        progress += 8 + Math.random() * 12;
        if (progress > 100) progress = 100;
        progressBar.style.width = progress + '%';

        const idx = Math.min(Math.floor(progress / 25), 4);
        const lang = localStorage.getItem('ocos_lang') || 'en';
        statusText.textContent = (messages[lang] || messages.en)[idx];

        if (progress >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            this.hideSplash();
          }, 600);
        }
      }, 200);
    },

    hideSplash() {
      const splash = document.getElementById('splash-screen');
      splash.classList.add('hide');
      setTimeout(() => {
        splash.style.display = 'none';
        this.showLogin();
      }, 600);
    },

    showLogin() {
      const login = document.getElementById('login-screen');
      login.style.display = 'flex';
      login.style.animation = 'fadeIn 0.8s ease';

      this.currentScreen = 'login';
      this.setupLogin();
    },

    setupLogin() {
      const self = this;

      function updateTime() {
        const now = new Date();
        const timeEl = document.getElementById('login-time');
        const dateEl = document.getElementById('login-date');
        if (timeEl) timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (dateEl) {
          const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
          dateEl.textContent = now.toLocaleDateString([], options);
        }
      }
      updateTime();
      setInterval(updateTime, 1000);

      const langBtns = document.querySelectorAll('.lang-btn');
      const savedLang = localStorage.getItem('ocos_lang') || 'en';

      langBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.lang === savedLang);
        btn.addEventListener('click', function() {
          langBtns.forEach(b => b.classList.remove('active'));
          this.classList.add('active');
          const lang = this.dataset.lang;
          localStorage.setItem('ocos_lang', lang);
          if (window.LANG && typeof LANG.setLanguage === 'function') {
            LANG.setLanguage(lang);
          }
        });
      });

      const enterBtn = document.querySelector('.login-enter-btn');
      enterBtn.addEventListener('click', () => {
        if (window.SoundManager && typeof SoundManager.init === 'function') {
          SoundManager.init();
        }
        if (window.SoundManager && typeof SoundManager.play === 'function') {
          SoundManager.play('open');
        }
        self.startDesktop();
      });

      const shutdownBtn = document.querySelector('.shutdown-btn');
      shutdownBtn.addEventListener('click', () => {
        if (window.ocosAPI) ocosAPI.quitApp();
      });
    },

    startDesktop() {
      const login = document.getElementById('login-screen');
      const desktop = document.getElementById('desktop');

      login.style.animation = 'fadeOut 0.4s ease';
      setTimeout(() => {
        login.style.display = 'none';
        desktop.style.display = 'block';
        desktop.style.animation = 'fadeIn 0.5s ease';
        this.currentScreen = 'desktop';

        this.initDesktop();
      }, 400);
    },

    initDesktop() {
      if (window.WindowManager && typeof WindowManager.init === 'function') {
        WindowManager.init();
      }
      if (window.VirtualDesktopManager && typeof VirtualDesktopManager.init === 'function') {
        VirtualDesktopManager.init();
      }

      if (window.SoundManager && typeof SoundManager.play === 'function') {
        SoundManager.play('boot');
      }
    }
  };

  window.addEventListener('error', function (e) {
    console.error('[OCOS]', e.message, e.filename, e.lineno);
  });

  window.addEventListener('unhandledrejection', function (e) {
    console.error('[OCOS] Unhandled Promise:', e.reason);
  });

  document.addEventListener('DOMContentLoaded', () => {
    const lang = localStorage.getItem('ocos_lang') || 'en';
    if (window.LANG && typeof LANG.setLanguage === 'function') {
      LANG.setLanguage(lang);
    }
    APP.init();
  });

  window.APP = APP;
})();
