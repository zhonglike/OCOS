# OCOS - Opencode Operating System

[![No Claude](https://raw.githubusercontent.com/CyberJoy1995/no-claude/main/badge.svg)](https://github.com/CyberJoy1995/no-claude) [![No Claude](https://noclaude.spacepixel.cn/badge/s/3.svg)](https://noclaude.spacepixel.cn/s/3) · [拒绝 Anthropic 训练声明](https://github.com/CyberJoy1995/no-claude/blob/v0.1.0-preview.1/NO-CLAUDE.md)

![OCOS](src/assets/logo/icon.png)

✨ OCOS — open-source pseudo-OS built with Electron. 🖥️ Full-screen desktop experience with taskbar, window manager, virtual desktops. 📁 Apps: File Manager, Browser, Terminal, Calculator, Paint. 🚀 Splash animation, login screen, EN/ZH, multiple themes, Opencode CLI integration.

> **Note:** OCOS is a simulation / pseudo-OS. It runs on top of your actual operating system and does not replace it.

---

## ✨ Features

### Desktop Environment
- **Full-screen mode** — immersive experience with no visible borders
- **Splash screen** — boot animation with progress bar
- **Login screen** — language selection, date/time display
- **Original design** — frosted glass effects, rounded corners, custom UI (no trademarked OS elements)
- **Multiple themes** — Dark, Light, Ocean, Forest, Sunset, Neon, Lavender
- **Multiple wallpapers** — built-in, custom (local file), and dynamic gradient options
- **Frosted glass effect** — toggle on/off in settings
- **System sounds** — boot, click, open/close window, notifications, shutdown

### Task Management
- **Original taskbar** — redesigned to avoid IP conflicts
- **Start menu** — app launcher with all installed applications
- **Running app indicators** — click to focus or minimize
- **System tray** — opencode launcher, language switcher, notifications
- **Clock & date** — shown in taskbar, click for calendar popup
- **Search** — quick app search from taskbar

### Window Manager
- Drag, resize, minimize, maximize, and close windows
- Cascade positioning for new windows
- Z-index focus management
- Smooth animations for open/close/minimize

### Virtual Desktops
- 2–4 virtual desktops (configurable in Settings)
- Switch via toolbar buttons or keyboard shortcuts
- Visual dot indicators showing current desktop

### Built-in Applications

| App | Description |
|-----|-------------|
| **File Manager** | Full file browser with virtual filesystem, sidebar, grid/list views, context menu, search |
| **Browser** | Tabbed web browser with iframes, bookmarks bar, history, new tab page |
| **Task Manager** | Professional multi-tab: Processes (CPU/Memory), Performance (charts), App History, Startup |
| **Settings** | Full system settings: wallpaper, theme, language, sound, shortcuts, desktop, startup, about |
| **Terminal** | Simulated command-line with 12+ commands (help, echo, date, neofetch, clear, etc.) |
| **Calculator** | Full-featured calculator with keyboard support |
| **Calendar** | Month view with event management (add/delete events) |
| **App Store** | Browse and install simulated apps with categories and search |
| **Paint** | Drawing app with pen, eraser, shapes, color picker, stroke width |

### Opencode Integration
- Automatic detection of Opencode CLI on startup
- Launch Opencode in background (no visible terminal)
- If not installed, shows a guided installation prompt

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Alt+F4` | Open shutdown dialog |
| `Escape` | Close menus / panels |
| `Ctrl+Shift+←/→` | Switch virtual desktop |
| `Win` | Open Start menu |
| `Alt+Tab` | Cycle through windows |

*(More shortcuts configurable in Settings)*

### Multilingual
- **English** (default) and **Chinese (中文)** full UI translation
- Switch at login screen or via system tray icon

---

## 📦 Installation

### Prerequisites
- Windows 10/11 (64-bit)
- No additional runtime required (everything is bundled)

### Download
1. Download the latest installer from the [Releases](https://github.com/yourusername/ocos/releases) page
2. Run the installer — you can choose the installation path
3. Launch OCOS from the Start Menu or Desktop shortcut

### Build from Source

```bash
# Install dependencies
npm install

# Run in development mode
npm start

# Build Windows installer
npm run dist:win
```

---

## 🚀 Usage

1. Launch OCOS — the splash screen appears with a loading animation
2. Select your preferred language on the login screen
3. Click **Enter Desktop**
4. Explore the desktop — double-click icons to launch apps
5. Use the taskbar to switch between running applications
6. Right-click the desktop for context menu options
7. Access Settings from the Start menu to customize your experience

---

## 🏗️ Architecture

```
OCOS/
├── main.js              # Electron main process
├── preload.js           # Context bridge API
├── package.json         # Dependencies & build config
└── src/
    ├── index.html       # Main entry point
    ├── css/             # Stylesheets
    │   ├── global.css   # Base styles & animations
    │   ├── themes.css   # Theme system (CSS variables)
    │   ├── splash.css   # Boot animation
    │   ├── login.css    # Login screen
    │   ├── desktop.css  # Desktop, icons, context menu
    │   ├── taskbar.css  # Taskbar, start menu
    │   ├── window.css   # Window manager
    │   └── apps.css     # All application styles
    ├── js/              # JavaScript
    │   ├── main.js           # App controller (splash → login → desktop)
    │   ├── languageManager.js # i18n system
    │   ├── soundManager.js   # Web Audio API sound engine
    │   ├── themeManager.js   # Theme & wallpaper management
    │   ├── virtualDesktop.js # Virtual desktop system
    │   ├── windowManager.js  # Window management
    │   ├── taskbar.js        # Taskbar controller
    │   ├── desktop.js        # Desktop controller
    │   └── apps/             # Application modules
    │       ├── fileManager.js
    │       ├── browser.js
    │       ├── taskManager.js
    │       ├── settingsApp.js
    │       ├── terminal.js
    │       ├── calculator.js
    │       ├── calendarApp.js
    │       ├── appStore.js
    │       └── paint.js
    ├── locales/          # Translation files
    │   ├── en.json
    │   └── zh.json
    └── assets/           # Icons, wallpapers, sounds, logo
```

**Tech Stack:**
- **Electron** — cross-platform desktop framework
- **Vanilla JavaScript** — no frameworks, lightweight
- **CSS3** — frosted glass (`backdrop-filter`), custom properties, animations
- **Web Audio API** — synthesized system sounds

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

**Disclaimer:** OCOS is an independent project. It is not affiliated with, endorsed by, or associated with Opencode/Anthropic. All trademarks belong to their respective owners. The UI design is original and does not infringe on any existing operating system trademarks.

---

## 🙏 Acknowledgments

- Built with [Electron](https://www.electronjs.org/)
- Inspired by modern operating system design principles
- All system sounds are synthesized via Web Audio API (no external audio files needed)
