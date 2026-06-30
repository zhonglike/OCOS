(function() {
  const appId = 'terminal';

  function launch() {
    const title = LANG.getString ? LANG.getString('app.' + appId) : (LANG['app.' + appId] || 'Terminal');
    const content = buildContent();
    WindowManager.createWindow(appId, title, content, { width: 800, height: 500 });
    setTimeout(() => {
      const termOutput = document.getElementById('term-output');
      if (termOutput) init(termOutput.closest('.app-window-content') || termOutput.parentElement);
    }, 50);
  }

  function buildContent() {
    return `
      <div style="display:flex;flex-direction:column;height:100%;background:#0a0a1a;color:#00ff41;font-family:'Cascadia Code','Fira Code','Consolas',monospace;font-size:14px;">
        <div id="term-output" style="flex:1;overflow-y:auto;padding:10px;white-space:pre-wrap;word-break:break-all;">
          <div>Welcome to OCOS Terminal v1.0</div>
          <div>Type 'help' to see available commands</div>
        </div>
        <div style="display:flex;padding:5px 10px 10px 10px;border-top:1px solid #00ff4144;">
          <span style="color:#00ff41;margin-right:5px;white-space:nowrap;">user@ocos:~$</span>
          <input id="term-input" type="text" style="flex:1;background:transparent;border:none;color:#00ff41;font-family:'Cascadia Code','Fira Code','Consolas',monospace;font-size:14px;outline:none;" autofocus />
        </div>
      </div>
    `;
  }

  function init(win) {
    const output = win.querySelector('#term-output');
    const input = win.querySelector('#term-input');

    const simulatedFiles = {
      'readme.txt': 'Welcome to OCOS! This is a simulated file system.',
      'notes.txt': 'Shopping list:\n- Milk\n- Eggs\n- Bread',
      'config.json': '{"theme": "dark", "language": "en"}',
      'hello.js': 'console.log("Hello, OCOS!");',
      'todo.md': '# TODO\n- Finish terminal app\n- Add more commands'
    };

    const commands = {
      help: function() {
        return `Available commands:
  help       - Show this help message
  echo       - Echo text
  date       - Show current date/time
  whoami     - Show current user
  neofetch   - Show system info
  clear      - Clear the terminal
  ls         - List files
  pwd        - Show current directory
  cat        - View file contents
  ocos       - Show OCOS version info
  calc       - Evaluate a math expression
  uptime     - Show system uptime
  uname      - Show system name`;
      },
      echo: function(args) {
        return args.join(' ');
      },
      date: function() {
        return new Date().toString();
      },
      whoami: function() {
        return 'user';
      },
      neofetch: function() {
        return `           .-::::::-.
         .:-::::::::::-.
       .:--------------::-.
      /-------------------::
     :----------------------:
    :------------------------:
   :--------------------------:
  :----------------------------:
 :------------------------------:
:--------------------------------:
|                                |
|    ██████╗  ██████╗ ██████╗    |
|   ██╔═══██╗██╔═══██╗██╔══██╗   |
|   ██║   ██║██║   ██║██████╔╝   |
|   ██║   ██║██║   ██║██╔══██╗   |
|   ╚██████╔╝╚██████╔╝██║  ██║   |
|    ╚═════╝  ╚═════╝ ╚═╝  ╚═╝   |
|                                |
:--------------------------------:
  :----------------------------:
   :--------------------------:
    :------------------------:
     :----------------------:
      \\-------------------::
       '::--------------::'
         ':-::::::::::-'
            '::::::-'

OS: OCOS 1.0.0
Host: Desktop
Kernel: 5.15.0-ocos
Uptime: ${getUptimeStr()}
Shell: OCOS Terminal
Resolution: 1920x1080
CPU: OCOS Virtual CPU (1 core)
GPU: OCOS Virtual GPU
Memory: 512MB / 1024MB`;
      },
      clear: function() {
        output.innerHTML = '';
        return null;
      },
      ls: function() {
        const files = Object.keys(simulatedFiles);
        const cols = 4;
        let result = '';
        for (let i = 0; i < files.length; i += cols) {
          result += files.slice(i, i + cols).map(f => f.padEnd(20)).join('') + '\n';
        }
        return result.trim();
      },
      pwd: function() {
        return '/home/user';
      },
      cat: function(args) {
        if (!args.length) return 'cat: missing operand';
        const file = args[0];
        if (simulatedFiles[file]) {
          return simulatedFiles[file];
        }
        return 'cat: ' + file + ': No such file or directory';
      },
      ocos: function() {
        return `OCOS 1.0.0 (Open Creative Operating System)
Built with web technologies
Copyright (c) 2024 OCOS Project`;
      },
      calc: function(args) {
        if (!args.length) return 'calc: missing expression';
        try {
          const expr = args.join(' ');
          const result = Function('"use strict"; return (' + expr + ')')();
          return result !== undefined ? expr + ' = ' + result : 'calc: invalid expression';
        } catch (e) {
          return 'calc: error - ' + e.message;
        }
      },
      uptime: function() {
        return 'up ' + getUptimeStr();
      },
      uname: function() {
        return 'OCOS 1.0.0';
      }
    };

    let startTime = Date.now();

    function getUptimeStr() {
      const seconds = Math.floor((Date.now() - startTime) / 1000);
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      let str = '';
      if (days > 0) str += days + ' day' + (days > 1 ? 's ' : ' ');
      if (hours > 0) str += hours + ' hour' + (hours > 1 ? 's ' : ' ');
      if (minutes > 0) str += minutes + ' min' + (minutes > 1 ? 's ' : ' ');
      str += secs + ' sec' + (secs !== 1 ? 's' : '');
      return str;
    }

    function scrollToBottom() {
      output.scrollTop = output.scrollHeight;
    }

    function printLine(text) {
      const line = document.createElement('div');
      line.textContent = text;
      output.appendChild(line);
      scrollToBottom();
    }

    function processCommand(cmd) {
      const trimmed = cmd.trim();
      if (!trimmed) return;
      printLine('user@ocos:~$ ' + trimmed);
      const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
      const command = parts[0].toLowerCase();
      const args = parts.slice(1).map(a => a.replace(/^"(.*)"$/, '$1'));

      if (commands[command]) {
        const result = commands[command](args);
        if (result !== null && result !== undefined) {
          const lines = result.toString().split('\n');
          lines.forEach(function(l) { printLine(l); });
        }
      } else {
        const cmdPath = trimmed.split(' ')[0];
        printLine('Command not found: ' + cmdPath);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Enter') {
        processCommand(input.value);
        input.value = '';
      }
    }

    function handleInputClick() {
      setTimeout(function() { scrollToBottom(); }, 10);
    }

    input.addEventListener('keydown', handleKeyDown);
    input.addEventListener('click', handleInputClick);

    setTimeout(function() {
      input.focus();
    }, 100);
  }

  window.apps = window.apps || {};
  window.apps[appId] = {
    launch: launch
  };
})();
