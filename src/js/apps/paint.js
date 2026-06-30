(function() {
  const appId = 'paint';

  function launch() {
    const title = LANG.getString ? LANG.getString('app.' + appId) : (LANG['app.' + appId] || 'Paint');
    const content = buildContent();
    WindowManager.focusOrCreate(appId, title, content, { width: 900, height: 600 });
    setTimeout(() => {
      const toolbar = document.getElementById('paint-toolbar');
      if (toolbar) init(toolbar.closest('.app-window-content') || toolbar.parentElement);
    }, 50);
  }

  function buildContent() {
    return `
      <div style="display:flex;flex-direction:column;height:100%;background:#1e1e2e;color:#cdd6f4;font-family:'Segoe UI',Tahoma,sans-serif;user-select:none;">
        <div id="paint-toolbar" style="display:flex;align-items:center;gap:6px;padding:6px 10px;background:#181825;border-bottom:1px solid #313244;flex-wrap:wrap;">
          <button data-tool="pen" style="background:#cba6f7;color:#1e1e2e;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:600;">Pen</button>
          <button data-tool="eraser" style="background:#313244;color:#cdd6f4;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;">Eraser</button>
          <button data-tool="rect" style="background:#313244;color:#cdd6f4;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;">Rect</button>
          <button data-tool="circle" style="background:#313244;color:#cdd6f4;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;">Circle</button>
          <button data-tool="line" style="background:#313244;color:#cdd6f4;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;">Line</button>
          <div style="width:1px;height:24px;background:#313244;margin:0 4px;"></div>
          <div id="paint-colors" style="display:flex;gap:3px;"></div>
          <div style="width:1px;height:24px;background:#313244;margin:0 4px;"></div>
          <div style="display:flex;align-items:center;gap:6px;font-size:12px;">
            <span>Size:</span>
            <input id="paint-size" type="range" min="1" max="20" value="3" style="width:80px;accent-color:#cba6f7;" />
            <span id="paint-size-label">3px</span>
          </div>
          <div style="flex:1;"></div>
          <button id="paint-clear" style="background:#f38ba8;color:#1e1e2e;border:none;padding:5px 12px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:600;">Clear</button>
        </div>
        <div style="flex:1;position:relative;overflow:hidden;background:#11111b;">
          <canvas id="paint-canvas" style="position:absolute;top:0;left:0;cursor:crosshair;"></canvas>
        </div>
        <div id="paint-status" style="display:flex;justify-content:space-between;padding:4px 10px;background:#181825;border-top:1px solid #313244;font-size:11px;color:#6c7086;">
          <span id="paint-coords">X: 0, Y: 0</span>
          <span id="paint-canvas-size">900 x 500</span>
        </div>
      </div>
    `;
  }

  function init(win) {
    var container = win.querySelector('div[style*="position:relative"]');
    var canvas = win.querySelector('#paint-canvas');
    var ctx = canvas.getContext('2d');
    var toolbar = win.querySelector('#paint-toolbar');
    var colorsEl = win.querySelector('#paint-colors');
    var sizeInput = win.querySelector('#paint-size');
    var sizeLabel = win.querySelector('#paint-size-label');
    var clearBtn = win.querySelector('#paint-clear');
    var coordsEl = win.querySelector('#paint-coords');
    var sizeEl = win.querySelector('#paint-canvas-size');

    var presetColors = ['#000000','#e03131','#1971c2','#2f9e44','#f08c00','#9c36b5','#ffffff','#e8590c'];
    var currentColor = '#000000';
    var currentTool = 'pen';
    var strokeWidth = 3;
    var isDrawing = false;
    var lastX = 0, lastY = 0;
    var startX = 0, startY = 0;
    var shapePreview = null;

    function resizeCanvas() {
      var rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      sizeEl.textContent = canvas.width + ' x ' + canvas.height;
      fillBackground();
    }

    function fillBackground() {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function setupColors() {
      colorsEl.innerHTML = '';
      presetColors.forEach(function(color) {
        var el = document.createElement('div');
        el.style.cssText = 'width:22px;height:22px;border-radius:4px;background:' + color + ';cursor:pointer;border:2px solid ' + (color === currentColor ? '#cba6f7' : 'transparent') + ';';
        if (color === '#ffffff') el.style.border = '2px solid #6c7086';
        el.addEventListener('click', function() {
          currentColor = color;
          colorsEl.querySelectorAll('div').forEach(function(d) {
            d.style.border = '2px solid transparent';
            if (d.style.background === '#ffffff' || d.style.background === 'rgb(255, 255, 255)') d.style.border = '2px solid #6c7086';
          });
          el.style.border = '2px solid #cba6f7';
        });
        colorsEl.appendChild(el);
      });
    }

    function setTool(tool) {
      currentTool = tool;
      toolbar.querySelectorAll('[data-tool]').forEach(function(btn) {
        btn.style.background = '#313244';
        btn.style.color = '#cdd6f4';
        btn.style.fontWeight = '400';
      });
      var activeBtn = toolbar.querySelector('[data-tool="' + tool + '"]');
      if (activeBtn) {
        activeBtn.style.background = '#cba6f7';
        activeBtn.style.color = '#1e1e2e';
        activeBtn.style.fontWeight = '600';
      }
      canvas.style.cursor = tool === 'eraser' ? 'none' : 'crosshair';
    }

    function getPos(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function startDraw(e) {
      var pos = getPos(e);
      isDrawing = true;
      lastX = pos.x;
      lastY = pos.y;
      startX = pos.x;
      startY = pos.y;

      if (currentTool === 'pen' || currentTool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
      }
    }

    function draw(e) {
      var pos = getPos(e);
      coordsEl.textContent = 'X: ' + Math.round(pos.x) + ', Y: ' + Math.round(pos.y);

      if (!isDrawing) return;

      if (currentTool === 'pen' || currentTool === 'eraser') {
        ctx.strokeStyle = currentTool === 'eraser' ? '#ffffff' : currentColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        lastX = pos.x;
        lastY = pos.y;
      }

      if (currentTool === 'rect' || currentTool === 'circle' || currentTool === 'line') {
        if (shapePreview) {
          ctx.putImageData(shapePreview, 0, 0);
        } else {
          shapePreview = ctx.getImageData(0, 0, canvas.width, canvas.height);
        }

        ctx.strokeStyle = currentColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();

        if (currentTool === 'rect') {
          var rx = Math.min(startX, pos.x);
          var ry = Math.min(startY, pos.y);
          var rw = Math.abs(pos.x - startX);
          var rh = Math.abs(pos.y - startY);
          ctx.strokeRect(rx, ry, rw, rh);
        } else if (currentTool === 'circle') {
          var cx = (startX + pos.x) / 2;
          var cy = (startY + pos.y) / 2;
          var r = Math.sqrt(Math.pow(pos.x - startX, 2) + Math.pow(pos.y - startY, 2)) / 2;
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (currentTool === 'line') {
          ctx.moveTo(startX, startY);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
        }
      }
    }

    function endDraw(e) {
      if (!isDrawing) return;
      isDrawing = false;
      if (currentTool === 'pen' || currentTool === 'eraser') {
        ctx.closePath();
      }
      shapePreview = null;
    }

    toolbar.addEventListener('click', function(e) {
      var btn = e.target.closest('[data-tool]');
      if (btn) {
        setTool(btn.getAttribute('data-tool'));
      }
    });

    sizeInput.addEventListener('input', function() {
      strokeWidth = parseInt(this.value);
      sizeLabel.textContent = strokeWidth + 'px';
    });

    clearBtn.addEventListener('click', function() {
      if (confirm('Clear the canvas?')) {
        fillBackground();
      }
    });

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', endDraw);
    canvas.addEventListener('mouseleave', function() {
      if (isDrawing) endDraw();
    });

    var resizeObs = new ResizeObserver(function() {
      var temp = ctx.getImageData(0, 0, canvas.width, canvas.height);
      resizeCanvas();
      ctx.putImageData(temp, 0, 0);
    });
    resizeObs.observe(container);

    setupColors();
    setTool('pen');
  }

  window.apps = window.apps || {};
  window.apps[appId] = {
    launch: launch
  };
})();
