(function() {
  const appId = 'calculator';

  function launch() {
    const title = LANG.getString ? LANG.getString('app.' + appId) : (LANG['app.' + appId] || 'Calculator');
    const content = buildContent();
    WindowManager.focusOrCreate(appId, title, content, {
      width: 320, height: 480,
      minWidth: 320, minHeight: 480
    });
    setTimeout(() => {
      const calcDisplay = document.getElementById('calc-display');
      if (calcDisplay) init(calcDisplay.closest('.app-window-content') || calcDisplay.parentElement);
    }, 50);
  }

  function buildContent() {
    return `
      <div style="display:flex;flex-direction:column;height:100%;background:#1e1e2e;color:#fff;font-family:'Segoe UI',Tahoma,sans-serif;user-select:none;">
        <div id="calc-display" style="flex:0 0 auto;padding:20px;text-align:right;background:#181825;border-bottom:1px solid #313244;">
          <div id="calc-expr" style="font-size:16px;color:#6c7086;min-height:24px;word-break:break-all;">&nbsp;</div>
          <div id="calc-result" style="font-size:36px;font-weight:300;min-height:48px;word-break:break-all;">0</div>
        </div>
        <div id="calc-buttons" style="flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;padding:2px;background:#11111b;">
          <button data-action="clear" style="background:#45475a;">C</button>
          <button data-action="negate" style="background:#45475a;">±</button>
          <button data-action="percent" style="background:#45475a;">%</button>
          <button data-action="op" data-value="/" style="background:#f38ba8;">÷</button>
          <button data-action="num" data-value="7" style="background:#313244;">7</button>
          <button data-action="num" data-value="8" style="background:#313244;">8</button>
          <button data-action="num" data-value="9" style="background:#313244;">9</button>
          <button data-action="op" data-value="*" style="background:#f38ba8;">×</button>
          <button data-action="num" data-value="4" style="background:#313244;">4</button>
          <button data-action="num" data-value="5" style="background:#313244;">5</button>
          <button data-action="num" data-value="6" style="background:#313244;">6</button>
          <button data-action="op" data-value="-" style="background:#f38ba8;">−</button>
          <button data-action="num" data-value="1" style="background:#313244;">1</button>
          <button data-action="num" data-value="2" style="background:#313244;">2</button>
          <button data-action="num" data-value="3" style="background:#313244;">3</button>
          <button data-action="op" data-value="+" style="background:#f38ba8;">+</button>
          <button data-action="num" data-value="0" style="grid-column:span 2;background:#313244;">0</button>
          <button data-action="num" data-value="." style="background:#313244;">.</button>
          <button data-action="equals" style="background:#a6e3a1;color:#1e1e2e;">=</button>
        </div>
      </div>
    `;
  }

  function init(win) {
    const exprEl = win.querySelector('#calc-expr');
    const resultEl = win.querySelector('#calc-result');
    const buttons = win.querySelector('#calc-buttons');
    let expression = '';
    let displayExpr = '';
    let result = '0';
    let justEvaluated = false;

    function updateDisplay() {
      exprEl.textContent = displayExpr || '\u00a0';
      resultEl.textContent = result;
    }

    function evaluate(expr) {
      try {
        const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        const val = Function('"use strict"; return (' + sanitized + ')')();
        if (typeof val === 'number' && !isFinite(val)) {
          return 'Error';
        }
        const str = parseFloat(val.toFixed(10)).toString();
        return str;
      } catch (e) {
        return 'Error';
      }
    }

    function handleNum(value) {
      if (justEvaluated) {
        expression = '';
        displayExpr = '';
        justEvaluated = false;
      }
      if (value === '.' && /\.$/.test(expression.split(/[\+\-\*\/]/).pop())) {
        return;
      }
      expression += value;
      displayExpr += value;
      result = expression;
      updateDisplay();
    }

    function handleOp(value) {
      justEvaluated = false;
      if (!expression.length && value === '-') {
        expression += value;
        displayExpr += '−';
        updateDisplay();
        return;
      }
      if (!expression.length) return;
      const lastChar = expression.slice(-1);
      if ('+-*/'.includes(lastChar)) {
        expression = expression.slice(0, -1);
        displayExpr = displayExpr.slice(0, -1);
      }
      expression += value;
      displayExpr += value === '*' ? '×' : value === '/' ? '÷' : value === '-' ? '−' : value;
      updateDisplay();
    }

    function handleEquals() {
      if (!expression.length) return;
      const evaled = evaluate(expression);
      result = evaled;
      exprEl.textContent = displayExpr + ' =';
      resultEl.textContent = result;
      expression = result !== 'Error' ? result : '';
      displayExpr = expression;
      justEvaluated = true;
    }

    function handleClear() {
      expression = '';
      displayExpr = '';
      result = '0';
      justEvaluated = false;
      updateDisplay();
    }

    function handleNegate() {
      if (justEvaluated) {
        if (result !== '0' && result !== 'Error') {
          result = parseFloat(result) * -1 + '';
          expression = result;
          displayExpr = result;
          updateDisplay();
        }
        return;
      }
      if (!expression.length) return;
      const numMatch = expression.match(/-?[\d.]+$/);
      if (numMatch) {
        const idx = numMatch.index;
        const num = numMatch[0];
        const negated = num.startsWith('-') ? num.slice(1) : '-' + num;
        expression = expression.slice(0, idx) + negated;
        const dispMatch = displayExpr.match(/-?[\d.]+$/);
        if (dispMatch) {
          displayExpr = displayExpr.slice(0, dispMatch.index) + (negated.startsWith('-') ? '−' + negated.slice(1) : negated);
        }
        result = expression;
        updateDisplay();
      }
    }

    function handlePercent() {
      if (!expression.length) return;
      const evaled = evaluate(expression);
      if (evaled !== 'Error') {
        const val = parseFloat(evaled) / 100;
        expression = '' + val;
        displayExpr = expression;
        result = expression;
        justEvaluated = false;
        exprEl.textContent = displayExpr || '\u00a0';
        resultEl.textContent = result;
      }
    }

    buttons.addEventListener('click', function(e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      var value = btn.getAttribute('data-value');

      if (SoundManager) SoundManager.play('click');

      switch (action) {
        case 'num': handleNum(value); break;
        case 'op': handleOp(value); break;
        case 'equals': handleEquals(); break;
        case 'clear': handleClear(); break;
        case 'negate': handleNegate(); break;
        case 'percent': handlePercent(); break;
      }
    });

    win.addEventListener('keydown', function(e) {
      var key = e.key;
      if (key >= '0' && key <= '9') { handleNum(key); e.preventDefault(); }
      else if (key === '.') { handleNum('.'); e.preventDefault(); }
      else if (key === '+') { handleOp('+'); e.preventDefault(); }
      else if (key === '-') { handleOp('-'); e.preventDefault(); }
      else if (key === '*') { handleOp('*'); e.preventDefault(); }
      else if (key === '/') { handleOp('/'); e.preventDefault(); }
      else if (key === 'Enter' || key === '=') { handleEquals(); e.preventDefault(); }
      else if (key === 'Backspace') {
        if (justEvaluated) { handleClear(); e.preventDefault(); return; }
        expression = expression.slice(0, -1);
        displayExpr = displayExpr.slice(0, -1);
        result = expression || '0';
        updateDisplay();
        e.preventDefault();
      }
      else if (key === 'Escape') { handleClear(); e.preventDefault(); }
      else if (key === '%') { handlePercent(); e.preventDefault(); }
    });

    updateDisplay();
  }

  window.apps = window.apps || {};
  window.apps[appId] = {
    launch: launch
  };
})();
