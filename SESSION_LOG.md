# OCOS — Session Log

## Date
2026-06-29

## Current State
- Project fully scaffolded, built, and installable
- Installer: `dist\OCOS Setup 1.0.0.exe` (76 MB, NSIS)

## Recent Changes

### Round 1 — Bug Fixes (22c9557)
- Window cascade: 40px offset per new window, single-instance `focusOrCreate`
- Locale path: `fetch('locales/...')` (relative to index.html)
- Installer: desktop + start menu shortcuts, custom install path (no admin)
- App icon: 256×256 PNG generated in `src/assets/logo/icon.png`

### Round 2 — JS Errors & Native Terminal (948bea2)
- **Native terminal**: Removed `cmd.exe /c start /b opencode` wrapper → direct `spawn('opencode', ..., {windowsHide:true, detached:true, stdio:'ignore', shell:false})`
- **CSP fix**: Added `file:` to `connect-src` and `default-src` so locale fetches work under `file://` protocol
- **LANG.setLanguage**: Also exposed via `window.LANG.setLanguage` (settings app was calling `window.LANG.setLanguage` but it only existed on `window.setLanguage`)
- **Global error handlers**: `window.onerror` + `unhandledrejection` in main.js
- **SoundManager init order**: Called `SoundManager.init()` before `play('open')` on login click; removed duplicate `init()` in `initDesktop()`

### Round 4 — Localization fix + UI redesign + Explorer management + Logo animation
- **Desktop icon labels**: Hardcoded English labels removed from `_defaultApps`; icons use `data-i18n` + `LANG.getString()` for ZH/EN switching
- **Language reactivity**: `language-changed` listener re-translates desktop icon labels on switch
- **Kill Explorer on start**: `main.js` uses `spawn('taskkill', ['/f', '/im', 'explorer.exe'])` after window ready-to-show
- **Restore Explorer on shutdown**: `main.js` spawns `explorer.exe` before `app.quit()` and in `window-all-closed`
- **Taskbar moved to right side**: vertical layout with search at top, running apps in middle, clock at bottom
- **Start button floating at bottom center**: circular glass button, opens start menu centered above it
- **Start menu redesigned**: wider (420px), increased grid gap (8px), more padding, search header with input field
- **Window preview on hover**: hovering a taskbar app button shows a floating preview panel to the left
- **HTML/CSS/JS rewritten**: fixed class/ID selector mismatch that broke the old start button; all selector names now match between HTML/CSS/JS
- **Window manager**: maximized state uses `calc(100vw - var(--tb-width))` for right-side taskbar
- **Notification/calendar repositioned**: shifted left to avoid overlap with right-side taskbar
- **Splash logo animation**: replaces old diamond SVG with "OC" + sliding "pen"/"ode" text wordmark; "OC" fades in first, then "pen"/"ode" slide from left with staggered delays, underline bar grows after
- **Login logo matching**: same opencode wordmark style on login screen (gradient "OC" + lighter "pen"/"ode")
- **App icon updated**: cleaner diamond/open-style SVG mark in `src/assets/logo/icon.svg`
- **AI icon prompts**: `src/assets/logo/AI_ICON_PROMPTS.md` with keywords + prompts for all 10 app icons

## Project Structure
```
E:\OCOS\
├── main.js              ← Electron main process
├── package.json
├── preload.js
├── SESSION_LOG.md
├── dist/                ← Build output (installer + unpacked)
├── src/
│   ├── index.html       ← Single-page app entry
│   ├── css/
│   │   ├── global.css   ─ CSS variables, animations
│   │   ├── themes.css   ─ 7 themes
│   │   ├── splash.css
│   │   ├── login.css
│   │   ├── desktop.css  ─ Desktop icons, start menu, context menu, overlays
│   │   ├── taskbar.css  ─ Bottom taskbar (to be rewritten)
│   │   ├── window.css   ─ Window frames, drag, resize
│   │   └── apps.css     ─ All 9 apps
│   ├── js/
│   │   ├── main.js              ← Renderer boot (splash→login→desktop)
│   │   ├── languageManager.js   ← Bilingual EN/ZH
│   │   ├── soundManager.js      ← Web Audio API system sounds
│   │   ├── themeManager.js      ← Theme/wallpaper switching
│   │   ├── virtualDesktop.js    ← 2-4 virtual desktops
│   │   ├── windowManager.js     ← Window CRUD, drag, resize, z-order
│   │   ├── taskbar.js           ← Taskbar logic (to be rewritten)
│   │   ├── desktop.js           ← Desktop icons, context menu
│   │   └── apps/  (9 app files)
│   ├── assets/logo/icon.png
│   └── locales/
│       ├── en.json
│       └── zh.json
└── build/
    └── icon.ico
```

## Configuration
- **Theme system**: 7 built-in themes (default, dark, light, ocean, forest, sunset, midnight) via CSS custom properties
- **Wallpapers**: Built-in gradient wallpapers + custom local image support
- **Virtual desktops**: Default 2, max 4, with toolbar indicators
- **Sounds**: 8 sounds (boot, click, open, close, shutdown, notification, error, hover) via Web Audio API synthesis; can be disabled/enabled in settings
- **Language**: EN/ZH with login-screen language selector; persisted in localStorage
- **Keyboard shortcuts**: Alt+F4 close, F11 fullscreen, Win+arrows snap, etc.

## Opencode Integration
- Checked at startup via `exec('where opencode')` → notified if missing
- Launched in background if found (spawned detached, hidden, no console)
- Tray icon in taskbar to manually launch

## Pending Tasks
1. Rebuild & verify: `npm run dist:win` to create new installer
2. Any remaining JS runtime errors
