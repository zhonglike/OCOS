(function() {
  const appId = 'calendar';

  function launch() {
    const title = LANG.getString ? LANG.getString('app.' + appId) : (LANG['app.' + appId] || 'Calendar');
    const content = buildContent();
    WindowManager.focusOrCreate(appId, title, content, { width: 500, height: 550 });
    setTimeout(() => {
      const calHeader = document.getElementById('cal-header');
      if (calHeader) init(calHeader.closest('.app-window-content') || calHeader.parentElement);
    }, 50);
  }

  function buildContent() {
    return `
      <div style="display:flex;flex-direction:column;height:100%;background:#1e1e2e;color:#cdd6f4;font-family:'Segoe UI',Tahoma,sans-serif;">
        <div id="cal-header" style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#181825;border-bottom:1px solid #313244;">
          <div>
            <button id="cal-today-btn" style="background:#45475a;color:#cdd6f4;border:none;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:13px;">Today</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="cal-prev" style="background:transparent;color:#cdd6f4;border:none;font-size:20px;cursor:pointer;padding:4px 8px;">&lt;</button>
            <select id="cal-month-select" style="background:#313244;color:#cdd6f4;border:none;padding:4px 8px;border-radius:4px;font-size:14px;"></select>
            <select id="cal-year-select" style="background:#313244;color:#cdd6f4;border:none;padding:4px 8px;border-radius:4px;font-size:14px;"></select>
            <button id="cal-next" style="background:transparent;color:#cdd6f4;border:none;font-size:20px;cursor:pointer;padding:4px 8px;">&gt;</button>
          </div>
        </div>
        <div id="cal-body" style="flex:1;display:flex;flex-direction:column;padding:12px;overflow:hidden;">
          <div id="cal-weekdays" style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-weight:600;color:#6c7086;font-size:13px;margin-bottom:8px;"></div>
          <div id="cal-days" style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;flex:1;align-content:start;"></div>
        </div>
        <div id="cal-event-panel" style="border-top:1px solid #313244;padding:10px 16px;background:#181825;min-height:60px;max-height:100px;overflow-y:auto;">
          <div id="cal-event-title" style="font-size:13px;color:#6c7086;">Click a date to view or add events</div>
          <div id="cal-event-list" style="margin-top:4px;"></div>
        </div>
      </div>
    `;
  }

  function init(win) {
    var weekdaysEl = win.querySelector('#cal-weekdays');
    var daysEl = win.querySelector('#cal-days');
    var monthSelect = win.querySelector('#cal-month-select');
    var yearSelect = win.querySelector('#cal-year-select');
    var prevBtn = win.querySelector('#cal-prev');
    var nextBtn = win.querySelector('#cal-next');
    var todayBtn = win.querySelector('#cal-today-btn');
    var eventTitle = win.querySelector('#cal-event-title');
    var eventList = win.querySelector('#cal-event-list');

    var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

    var now = new Date();
    var currentMonth = now.getMonth();
    var currentYear = now.getFullYear();
    var selectedDate = null;

    function getEvents() {
      try {
        var data = localStorage.getItem('ocos_calendar_events');
        return data ? JSON.parse(data) : {};
      } catch (e) { return {}; }
    }

    function saveEvents(events) {
      localStorage.setItem('ocos_calendar_events', JSON.stringify(events));
    }

    function getDateKey(year, month, day) {
      return year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    }

    function addEvent(dateStr) {
      var name = prompt('Enter event name:');
      if (name && name.trim()) {
        var events = getEvents();
        if (!events[dateStr]) events[dateStr] = [];
        events[dateStr].push({ name: name.trim(), date: dateStr });
        saveEvents(events);
        render();
      }
    }

    function removeEvent(dateStr, index) {
      var events = getEvents();
      if (events[dateStr]) {
        events[dateStr].splice(index, 1);
        if (!events[dateStr].length) delete events[dateStr];
        saveEvents(events);
        render();
      }
    }

    function populateSelects() {
      monthSelect.innerHTML = '';
      for (var i = 0; i < 12; i++) {
        var opt = document.createElement('option');
        opt.value = i;
        opt.textContent = months[i];
        if (i === currentMonth) opt.selected = true;
        monthSelect.appendChild(opt);
      }
      yearSelect.innerHTML = '';
      for (var y = currentYear - 50; y <= currentYear + 50; y++) {
        var opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        if (y === currentYear) opt.selected = true;
        yearSelect.appendChild(opt);
      }
    }

    function renderWeekdays() {
      weekdaysEl.innerHTML = '';
      for (var i = 0; i < 7; i++) {
        var el = document.createElement('div');
        el.textContent = weekdays[i];
        weekdaysEl.appendChild(el);
      }
    }

    function render() {
      daysEl.innerHTML = '';
      var firstDay = new Date(currentYear, currentMonth, 1).getDay();
      var daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      var today = new Date();
      var events = getEvents();

      for (var i = 0; i < firstDay; i++) {
        var empty = document.createElement('div');
        empty.style.height = '36px';
        daysEl.appendChild(empty);
      }

      for (var d = 1; d <= daysInMonth; d++) {
        var dayEl = document.createElement('div');
        dayEl.textContent = d;
        dayEl.style.cssText = 'height:36px;display:flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;font-size:13px;position:relative;';
        var isToday = d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
        var dateKey = getDateKey(currentYear, currentMonth, d);
        var dayEvents = events[dateKey];

        if (isToday) {
          dayEl.style.background = '#cba6f7';
          dayEl.style.color = '#1e1e2e';
          dayEl.style.fontWeight = '600';
        } else {
          dayEl.style.background = 'transparent';
          dayEl.style.color = '#cdd6f4';
        }

        if (selectedDate && selectedDate.getTime() === new Date(currentYear, currentMonth, d).getTime()) {
          dayEl.style.border = '2px solid #89b4fa';
          dayEl.style.borderRadius = '6px';
        }

        if (dayEvents && dayEvents.length) {
          var dot = document.createElement('div');
          dot.style.cssText = 'position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:5px;height:5px;border-radius:50%;background:#f9e2af;';
          dayEl.appendChild(dot);
        }

        dayEl.addEventListener('click', (function(dateObj, key) {
          return function() {
            selectedDate = dateObj;
            render();
            var evts = getEvents()[key] || [];
            var ds = months[dateObj.getMonth()] + ' ' + dateObj.getDate() + ', ' + dateObj.getFullYear();
            if (evts.length) {
              eventTitle.textContent = 'Events for ' + ds + ':';
              eventList.innerHTML = '';
              evts.forEach(function(ev, idx) {
                var item = document.createElement('div');
                item.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:2px 0;font-size:13px;';
                var nameSpan = document.createElement('span');
                nameSpan.textContent = ev.name;
                var delBtn = document.createElement('button');
                delBtn.textContent = '✕';
                delBtn.style.cssText = 'background:transparent;border:none;color:#f38ba8;cursor:pointer;font-size:12px;margin-left:8px;';
                delBtn.addEventListener('click', function(e) {
                  e.stopPropagation();
                  removeEvent(key, idx);
                });
                item.appendChild(nameSpan);
                item.appendChild(delBtn);
                eventList.appendChild(item);
              });
            } else {
              eventTitle.textContent = 'No events for ' + ds + '. Click to add one.';
              eventList.innerHTML = '';
            }
          };
        })(new Date(currentYear, currentMonth, d), dateKey));

        dayEl.addEventListener('dblclick', (function(key) {
          return function() { addEvent(key); };
        })(dateKey));

        daysEl.appendChild(dayEl);
      }

      monthSelect.value = currentMonth;
      yearSelect.value = currentYear;
    }

    function changeMonth(delta) {
      currentMonth += delta;
      if (currentMonth > 11) { currentMonth = 0; currentYear++; }
      if (currentMonth < 0) { currentMonth = 11; currentYear--; }
      populateSelects();
      render();
    }

    function goToToday() {
      var today = new Date();
      currentMonth = today.getMonth();
      currentYear = today.getFullYear();
      selectedDate = null;
      populateSelects();
      render();
      eventTitle.textContent = 'Click a date to view or add events';
      eventList.innerHTML = '';
    }

    prevBtn.addEventListener('click', function() { changeMonth(-1); });
    nextBtn.addEventListener('click', function() { changeMonth(1); });
    todayBtn.addEventListener('click', goToToday);

    monthSelect.addEventListener('change', function() {
      currentMonth = parseInt(this.value);
      selectedDate = null;
      render();
      eventTitle.textContent = 'Click a date to view or add events';
      eventList.innerHTML = '';
    });

    yearSelect.addEventListener('change', function() {
      currentYear = parseInt(this.value);
      selectedDate = null;
      render();
      eventTitle.textContent = 'Click a date to view or add events';
      eventList.innerHTML = '';
    });

    populateSelects();
    renderWeekdays();
    render();
  }

  window.apps = window.apps || {};
  window.apps[appId] = {
    launch: launch
  };
})();
