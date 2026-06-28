(function() {
  const appId = 'taskManager';

  let activeTab = 'processes';
  let processData = [];
  let cpuHistory = [];
  let updateInterval = null;
  let canvasCtx = null;
  let appLaunchCounts = JSON.parse(localStorage.getItem('tm_appLaunches') || '{}');
  let startupItems = JSON.parse(localStorage.getItem('tm_startupItems') || '[]');

  const systemProcesses = [
    { id: 'sys', name: 'System', cpu: 2, mem: 120, status: 'Running', system: true },
    { id: 'kernel', name: 'OCOS Kernel', cpu: 5, mem: 256, status: 'Running', system: true },
    { id: 'graphics', name: 'Graphics', cpu: 8, mem: 180, status: 'Running', system: true },
    { id: 'audio', name: 'Audio', cpu: 1, mem: 64, status: 'Running', system: true }
  ];

  function getWindowProcesses() {
    const wins = WindowManager ? Object.keys(WindowManager.getWindows ? WindowManager.getWindows() : {}) : [];
    return wins.map((winId, i) => {
      const wData = WindowManager.getWindowData ? WindowManager.getWindowData(winId) : null;
      return {
        id: winId,
        name: wData ? (wData.title || wData.appId) : winId,
        appId: wData ? wData.appId : null,
        cpu: Math.floor(Math.random() * 15) + 1,
        mem: Math.floor(Math.random() * 80) + 20,
        status: 'Running',
        system: false
      };
    });
  }

  function updateProcessData() {
    const wins = getWindowProcesses();
    processData = systemProcesses.map(p => ({
      ...p,
      cpu: Math.max(0, p.cpu + Math.floor(Math.random() * 6) - 3),
      mem: Math.max(10, p.mem + Math.floor(Math.random() * 20) - 10)
    })).concat(wins.map(w => ({
      ...w,
      cpu: Math.max(0, w.cpu + Math.floor(Math.random() * 6) - 3),
      mem: Math.max(10, w.mem + Math.floor(Math.random() * 10) - 5)
    })));

    const totalCpu = processData.reduce((s, p) => s + p.cpu, 0);
    cpuHistory.push(Math.min(totalCpu, 100));
    if (cpuHistory.length > 60) cpuHistory.shift();
  }

  function endProcess(procId) {
    const proc = processData.find(p => p.id === procId);
    if (!proc || proc.system) return;
    if (WindowManager && WindowManager.closeWindow) {
      WindowManager.closeWindow(procId);
    }
    processData = processData.filter(p => p.id !== procId);
    renderProcesses();
  }

  function buildContent() {
    return `
      <div class="tm-root">
        <style>
          .tm-root { display:flex; flex-direction:column; height:100%; font-family:Segoe UI,sans-serif; font-size:13px; color:#ccc; background:#1e1e2e; }
          .tm-tabs { display:flex; background:#252536; border-bottom:1px solid #333; }
          .tm-tab { padding:8px 20px; cursor:pointer; color:#888; font-size:12px; border-bottom:2px solid transparent; }
          .tm-tab:hover { color:#ddd; background:#2a2a3e; }
          .tm-tab.active { color:#6c6cf0; border-bottom-color:#6c6cf0; }
          .tm-content { flex:1; overflow-y:auto; padding:12px; }
          .tm-table { width:100%; border-collapse:collapse; }
          .tm-table th { text-align:left; padding:8px 12px; border-bottom:2px solid #333; color:#888; font-size:11px; font-weight:600; }
          .tm-table td { padding:6px 12px; border-bottom:1px solid #2a2a2a; font-size:12px; color:#aaa; }
          .tm-table tr:hover { background:#2a2a4a; }
          .tm-table tr.selected { background:#333366; }
          .tm-btn { padding:4px 12px; background:#6c3030; color:#eee; border:none; border-radius:4px; cursor:pointer; font-size:11px; }
          .tm-btn:hover { background:#8c4040; }
          .tm-btn:disabled { background:#333; color:#666; cursor:default; }
          .tm-perf-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
          .tm-perf-card { background:#252536; border-radius:8px; padding:16px; border:1px solid #333; }
          .tm-perf-card h3 { margin:0 0 12px; font-size:13px; color:#ddd; }
          .tm-perf-bar-bg { height:20px; background:#1a1a2e; border-radius:10px; overflow:hidden; margin:4px 0 8px; }
          .tm-perf-bar { height:100%; border-radius:10px; transition:width 0.5s ease; }
          .tm-perf-bar.cpu { background:linear-gradient(90deg,#6c6cf0,#8c8cff); }
          .tm-perf-bar.mem { background:linear-gradient(90deg,#4caf50,#66bb6a); }
          .tm-perf-bar.net { background:linear-gradient(90deg,#ff9800,#ffb74d); }
          .tm-perf-label { display:flex; justify-content:space-between; font-size:11px; color:#888; }
          .tm-canvas { width:100%; height:80px; background:#1a1a2e; border-radius:6px; margin-top:8px; }
          .tm-history-list { list-style:none; margin:0; padding:0; }
          .tm-history-item { padding:8px 12px; border-bottom:1px solid #2a2a2a; font-size:12px; color:#aaa; }
          .tm-history-item span { color:#6c6cf0; }
          .tm-startup-item { display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-bottom:1px solid #2a2a2a; }
          .tm-startup-item label { font-size:12px; color:#aaa; cursor:pointer; }
          .tm-switch { position:relative; width:36px; height:18px; }
          .tm-switch input { opacity:0; width:0; height:0; }
          .tm-slider { position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background:#333; border-radius:18px; transition:0.3s; }
          .tm-slider:before { content:""; position:absolute; height:14px; width:14px; left:2px; bottom:2px; background:#888; border-radius:50%; transition:0.3s; }
          .tm-switch input:checked + .tm-slider { background:#6c6cf0; }
          .tm-switch input:checked + .tm-slider:before { transform:translateX(18px); background:#fff; }
        </style>
        <div class="tm-tabs" id="tm-tabs">
          <div class="tm-tab active" data-tab="processes">Processes</div>
          <div class="tm-tab" data-tab="performance">Performance</div>
          <div class="tm-tab" data-tab="history">App History</div>
          <div class="tm-tab" data-tab="startup">Startup</div>
        </div>
        <div class="tm-content" id="tm-content"></div>
      </div>
    `;
  }

  function renderProcesses() {
    const container = document.querySelector('#tm-content');
    if (!container || activeTab !== 'processes') return;
    container.innerHTML = `
      <div style="margin-bottom:8px;color:#888;font-size:11px;">Double-click a process or select and click End Task</div>
      <table class="tm-table">
        <thead><tr><th>Name</th><th>CPU %</th><th>Memory (MB)</th><th>Status</th><th></th></tr></thead>
        <tbody id="tm-proc-body">
          ${processData.map(p => `
            <tr data-name="${p.name}" data-system="${p.system}">
              <td>${p.system ? '⚙ ' : '▸ '}${p.name}</td>
              <td>${p.cpu}%</td>
              <td>${p.mem} MB</td>
              <td>${p.status}</td>
              <td>${p.system ? '' : '<button class="tm-btn end-task-btn" data-id="' + p.id + '">End Task</button>'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    const tbody = container.querySelector('#tm-proc-body');
    if (tbody) {
      tbody.querySelectorAll('tr').forEach(row => {
        row.addEventListener('click', () => {
          tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
          row.classList.add('selected');
        });
        row.addEventListener('dblclick', (e) => {
          const btn = row.querySelector('.end-task-btn');
          if (btn) btn.click();
        });
      });
      tbody.querySelectorAll('.end-task-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          endProcess(btn.dataset.id);
        });
      });
    }
  }

  function renderPerformance() {
    const container = document.querySelector('#tm-content');
    if (!container || activeTab !== 'performance') return;
    const totalCpu = processData.reduce((s, p) => s + p.cpu, 0);
    const totalMem = processData.reduce((s, p) => s + p.mem, 0);
    const netActivity = Math.floor(Math.random() * 50) + 5;

    container.innerHTML = `
      <div class="tm-perf-grid">
        <div class="tm-perf-card">
          <h3>CPU Usage</h3>
          <div class="tm-perf-label"><span>${Math.min(totalCpu, 100)}%</span></div>
          <div class="tm-perf-bar-bg"><div class="tm-perf-bar cpu" style="width:${Math.min(totalCpu, 100)}%"></div></div>
          <canvas class="tm-canvas" id="tm-cpu-canvas"></canvas>
        </div>
        <div class="tm-perf-card">
          <h3>Memory Usage</h3>
          <div class="tm-perf-label"><span>${totalMem} MB used</span></div>
          <div class="tm-perf-bar-bg"><div class="tm-perf-bar mem" style="width:${Math.min(totalMem / 10, 100)}%"></div></div>
        </div>
        <div class="tm-perf-card">
          <h3>Network Activity</h3>
          <div class="tm-perf-label"><span>${netActivity} KB/s</span></div>
          <div class="tm-perf-bar-bg"><div class="tm-perf-bar net" style="width:${Math.min(netActivity * 2, 100)}%"></div></div>
        </div>
        <div class="tm-perf-card">
          <h3>System Info</h3>
          <div style="font-size:12px;color:#aaa;line-height:1.8;">
            <div>Processes: ${processData.length}</div>
            <div>Uptime: ${Math.floor(Math.random() * 120 + 10)} min</div>
            <div>CPU Threads: 8</div>
            <div>Memory Total: 8192 MB</div>
          </div>
        </div>
      </div>
    `;

    const canvas = document.getElementById('tm-cpu-canvas');
    if (canvas) {
      canvasCtx = canvas.getContext('2d');
      canvas.width = canvas.clientWidth * 2;
      canvas.height = canvas.clientHeight * 2;
      canvasCtx.scale(2, 2);
      drawSparkline();
    }
  }

  function drawSparkline() {
    const canvas = document.getElementById('tm-cpu-canvas');
    if (!canvas || !canvasCtx) return;
    const ctx = canvasCtx;
    const w = canvas.width / 2;
    const h = canvas.height / 2;
    ctx.clearRect(0, 0, w, h);

    if (cpuHistory.length < 2) return;

    const maxVal = Math.max(...cpuHistory, 1);
    const stepX = w / (cpuHistory.length - 1);

    ctx.beginPath();
    ctx.strokeStyle = '#6c6cf0';
    ctx.lineWidth = 2;
    for (let i = 0; i < cpuHistory.length; i++) {
      const x = i * stepX;
      const y = h - (cpuHistory[i] / maxVal) * (h - 4) - 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(108,108,240,0.1)';
    ctx.lineTo((cpuHistory.length - 1) * stepX, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  function renderHistory() {
    const container = document.querySelector('#tm-content');
    if (!container || activeTab !== 'history') return;
    const entries = Object.entries(appLaunchCounts).sort((a, b) => b[1] - a[1]);
    container.innerHTML = `
      <div style="margin-bottom:12px;color:#888;font-size:11px;">App launch history (recorded since Task Manager first opened)</div>
      ${entries.length === 0 ? '<div style="color:#555;text-align:center;padding:40px;">No history yet. Launch some apps!</div>' :
        `<ul class="tm-history-list">${entries.map(([name, count]) =>
          `<li class="tm-history-item"><span>${name}</span> — launched ${count} time${count > 1 ? 's' : ''}</li>`
        ).join('')}</ul>`
      }
    `;
  }

  function renderStartup() {
    const container = document.querySelector('#tm-content');
    if (!container || activeTab !== 'startup') return;
    const items = startupItems.length > 0 ? startupItems : [
      { name: 'File Manager', enabled: true },
      { name: 'Settings', enabled: false },
      { name: 'Browser', enabled: false }
    ];
    container.innerHTML = `
      <div style="margin-bottom:12px;color:#888;font-size:11px;">Apps that start when OCOS launches</div>
      ${items.map((item, i) => `
        <div class="tm-startup-item">
          <label>${item.name}</label>
          <label class="tm-switch">
            <input type="checkbox" class="startup-toggle" data-index="${i}" ${item.enabled ? 'checked' : ''} />
            <span class="tm-slider"></span>
          </label>
        </div>
      `).join('')}
    `;
    container.querySelectorAll('.startup-toggle').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const idx = parseInt(e.target.dataset.index);
        if (startupItems[idx]) {
          startupItems[idx].enabled = e.target.checked;
          localStorage.setItem('tm_startupItems', JSON.stringify(startupItems));
        }
      });
    });
  }

  function renderActiveTab() {
    switch (activeTab) {
      case 'processes': renderProcesses(); break;
      case 'performance': renderPerformance(); break;
      case 'history': renderHistory(); break;
      case 'startup': renderStartup(); break;
    }
  }

  function recordLaunch(appName) {
    appLaunchCounts[appName] = (appLaunchCounts[appName] || 0) + 1;
    localStorage.setItem('tm_appLaunches', JSON.stringify(appLaunchCounts));
  }

  function launch() {
    const content = buildContent();
    WindowManager.focusOrCreate(appId, LANG.getString('app.taskManager'), content, {
      width: 750, height: 550
    });

    setTimeout(() => {
      const root = document.querySelector('.tm-root');
      if (!root) return;

      // Tab switching
      root.querySelectorAll('.tm-tab').forEach(el => {
        el.addEventListener('click', () => {
          root.querySelectorAll('.tm-tab').forEach(t => t.classList.remove('active'));
          el.classList.add('active');
          activeTab = el.dataset.tab;
          renderActiveTab();
          if (activeTab === 'performance') {
            setTimeout(() => drawSparkline(), 50);
          }
        });
      });

      updateProcessData();
      renderActiveTab();

      // Record this launch
      recordLaunch('Task Manager');

      updateInterval = setInterval(() => {
        updateProcessData();
        if (activeTab === 'processes') renderProcesses();
        if (activeTab === 'performance') {
          renderPerformance();
          drawSparkline();
        }
      }, 2000);

      // Cleanup on window close
      const cleanup = () => {
        if (updateInterval) {
          clearInterval(updateInterval);
          updateInterval = null;
        }
      };
      // Monitor for window removal
      const origClose = WindowManager.closeWindow;
      if (origClose) {
        WindowManager._origClose = WindowManager._origClose || origClose;
        WindowManager.closeWindow = function(id) {
          if (id === appId && updateInterval) {
            clearInterval(updateInterval);
            updateInterval = null;
          }
          return (WindowManager._origClose || origClose).call(WindowManager, id);
        };
      }
    }, 50);
  }

  window.apps = window.apps || {};
  window.apps[appId] = { launch };
})();
