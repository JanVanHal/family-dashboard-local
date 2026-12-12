(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const LS_KEY = 'familyDashboard.v1';
  const SECTIONS = ['family', 'calendar', 'inbox', 'weather', 'budget'];
  const SECTION_TITLES = {
    family: 'Family members',
    calendar: 'Family calendar',
    inbox: 'Family business',
    weather: 'Local weather',
    budget: 'Family budget',
  };
  const RATES = { THB: 1, USD: 35, EUR: 38 };
  const CURRENCIES = ['THB', 'USD', 'EUR'];
  const GOOGLE_SCOPES = [
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/gmail.readonly',
  ].join(' ');

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const uid = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseISO = (s) => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  };
  const addDays = (dateStr, n) => {
    const d = parseISO(dateStr);
    d.setDate(d.getDate() + n);
    return isoLocal(d);
  };
  const todayISO = () => isoLocal(new Date());
  const fmtMoney = (amount, currency) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'THB' ? 0 : 2,
  }).format(amount);
  const fmtDate = (dateStr, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
    parseISO(dateStr).toLocaleDateString('en-GB', opts);

  const DEMO_COLORS = ['#0f9d8f', '#e08a1e', '#d8558c', '#3d7bd6'];

  function seed() {
    const t = todayISO();
    const members = [
      { id: 'm1', name: 'Maya', color: DEMO_COLORS[0] },
      { id: 'm2', name: 'Daniel', color: DEMO_COLORS[1] },
      { id: 'm3', name: 'Lily', color: DEMO_COLORS[2] },
      { id: 'm4', name: 'Noah', color: DEMO_COLORS[3] },
    ];
    const events = [
      { id: uid('ev'), memberId: 'm3', title: 'School pick-up', date: t, start: '15:30', end: '16:00', notes: 'Gate 2' },
      { id: uid('ev'), memberId: 'm4', title: 'Football practice', date: t, start: '17:00', end: '18:30', notes: 'Cleats in the car' },
      { id: uid('ev'), memberId: 'm1', title: 'Dentist', date: addDays(t, 1), start: '09:00', end: '09:45', notes: '' },
      { id: uid('ev'), memberId: 'm2', title: 'Supplier call', date: addDays(t, 1), start: '11:00', end: '11:30', notes: 'Quote for the new order' },
      { id: uid('ev'), memberId: 'm3', title: 'Lily sleepover', date: addDays(t, 2), start: '18:00', end: '', notes: 'Bring sleeping bag' },
      { id: uid('ev'), memberId: 'm1', title: 'Family dinner', date: addDays(t, 4), start: '19:00', end: '21:00', notes: 'Riverside place' },
      { id: uid('ev'), memberId: 'm2', title: 'Tax paperwork', date: addDays(t, 6), start: '', end: '', notes: 'Upload receipts' },
    ];
    const inbox = [
      { id: uid('in'), source: 'demo', from: 'Hillcrest School', subject: 'Permission slip due Friday', body: 'The museum trip form needs a signature before Friday afternoon.', status: 'open' },
      { id: uid('in'), source: 'demo', from: 'Bright Books Ltd', subject: 'Invoice #2481', body: 'Invoice for the December stock order. Payment due in 14 days.', status: 'open' },
      { id: uid('in'), source: 'demo', from: 'Mae Ping Plumbing', subject: 'Quote for the water heater', body: 'Parts plus labour quoted at 8,500 THB. Can start next Tuesday.', status: 'open' },
    ];
    const budget = [
      { id: uid('bu'), type: 'income', label: 'Salary', category: 'Other', amount: 85000, currency: 'THB', date: addDays(t, -12) },
      { id: uid('bu'), type: 'income', label: 'Side project', category: 'Business', amount: 350, currency: 'USD', date: addDays(t, -6) },
      { id: uid('bu'), type: 'expense', label: 'Rent', category: 'Housing', amount: 25000, currency: 'THB', date: addDays(t, -10) },
      { id: uid('bu'), type: 'expense', label: 'Groceries', category: 'Groceries', amount: 6200, currency: 'THB', date: addDays(t, -4) },
      { id: uid('bu'), type: 'expense', label: 'School fees', category: 'School', amount: 12000, currency: 'THB', date: addDays(t, -3) },
      { id: uid('bu'), type: 'expense', label: 'Packaging', category: 'Business', amount: 85, currency: 'USD', date: addDays(t, -2) },
      { id: uid('bu'), type: 'expense', label: 'Weekend out', category: 'Fun', amount: 2500, currency: 'THB', date: addDays(t, -1) },
    ];
    return {
      version: 1,
      members,
      events,
      inbox,
      budget,
      settings: {
        city: 'Chiang Mai',
        lat: 18.7883,
        lon: 98.9853,
        clientId: '',
        displayCurrency: 'THB',
        theme: 'light',
      },
      layout: [...SECTIONS],
      collapsed: {},
      weather: null,
    };
  }

  function normalize(raw) {
    const base = seed();
    if (!raw || typeof raw !== 'object') return base;
    const out = {
      ...base,
      ...raw,
      settings: { ...base.settings, ...(raw.settings || {}) },
      collapsed: { ...(raw.collapsed || {}) },
    };
    out.members = Array.isArray(raw.members) ? raw.members.filter((m) => m && m.id && m.name) : base.members;
    out.events = Array.isArray(raw.events) ? raw.events.filter((e) => e && e.id && e.date && e.title) : base.events;
    out.inbox = Array.isArray(raw.inbox) ? raw.inbox.filter((i) => i && i.id && i.subject) : base.inbox;
    out.budget = Array.isArray(raw.budget) ? raw.budget.filter((b) => b && b.id && b.amount != null) : base.budget;
    out.layout = Array.isArray(raw.layout) ? raw.layout.filter((id) => SECTIONS.includes(id)) : [...SECTIONS];
    SECTIONS.forEach((id) => { if (!out.layout.includes(id)) out.layout.push(id); });
    if (!CURRENCIES.includes(out.settings.displayCurrency)) out.settings.displayCurrency = 'THB';
    if (!['light', 'dark'].includes(out.settings.theme)) out.settings.theme = 'light';
    return out;
  }

  let state;
  try {
    state = normalize(JSON.parse(localStorage.getItem(LS_KEY) || 'null'));
  } catch (err) {
    console.warn('Could not read saved data, starting from demo.', err);
    state = seed();
  }

  const save = () => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch (err) {
      toast('Could not save in this browser. Storage may be full.');
      console.warn(err);
    }
  };

  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  const membersById = () => Object.fromEntries(state.members.map((m) => [m.id, m]));

  // ---------- Theme and layout ----------

  function applyTheme() {
    document.documentElement.dataset.theme = state.settings.theme;
    const dark = state.settings.theme === 'dark';
    const btn = $('#themeToggle');
    btn.textContent = dark ? '☀️ Light' : '🌙 Dark';
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0d1513' : '#f4f7f6');
  }

  function applyLayout() {
    const dash = $('#dashboard');
    state.layout.forEach((id) => {
      const card = dash.querySelector(`[data-section="${id}"]`);
      if (card) dash.appendChild(card);
    });
    $$('.card', dash).forEach((card) => {
      const id = card.dataset.section;
      const collapsed = Boolean(state.collapsed[id]);
      card.classList.toggle('collapsed', collapsed);
      const btn = $('.collapse', card);
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.textContent = collapsed ? '+' : '−';
      btn.setAttribute('aria-label', collapsed ? 'Expand section' : 'Collapse section');
    });
  }

  function saveLayoutFromDom() {
    state.layout = $$('#dashboard .card').map((c) => c.dataset.section);
    save();
  }

  function wireCardChrome() {
    $$('#dashboard .card').forEach((card) => {
      const id = card.dataset.section;

      $('.collapse', card).addEventListener('click', () => {
        state.collapsed[id] = !state.collapsed[id];
        save();
        applyLayout();
      });

      const move = (dir) => {
        const list = [...state.layout];
        const index = list.indexOf(id);
        const next = index + dir;
        if (next < 0 || next >= list.length) return;
        [list[index], list[next]] = [list[next], list[index]];
        state.layout = list;
        save();
        applyLayout();
        const focusTarget = $(`[data-section="${id}"] .move-${dir > 0 ? 'down' : 'up'}`);
        if (focusTarget) focusTarget.focus();
      };
      $('.move-up', card).addEventListener('click', () => move(-1));
      $('.move-down', card).addEventListener('click', () => move(1));

      const handle = $('.drag-handle', card);
      handle.addEventListener('mousedown', () => card.setAttribute('draggable', 'true'));
      handle.addEventListener('touchstart', () => card.setAttribute('draggable', 'true'), { passive: true });
      handle.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toast('Drag this handle, or use the arrow buttons to move the section.');
        }
      });

      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', id);
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        card.removeAttribute('draggable');
        $$('.card.drag-over').forEach((c) => c.classList.remove('drag-over'));
        saveLayoutFromDom();
      });
    });

    const dash = $('#dashboard');
    dash.addEventListener('dragover', (e) => {
      const dragging = $('.card.dragging');
      if (!dragging) return;
      e.preventDefault();
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('#dashboard .card');
      $$('.card.drag-over').forEach((c) => c.classList.remove('drag-over'));
      if (!target || target === dragging) return;
      target.classList.add('drag-over');
      const rect = target.getBoundingClientRect();
      const before = e.clientY < rect.top + rect.height / 2;
      dash.insertBefore(dragging, before ? target : target.nextSibling);
    });
    dash.addEventListener('drop', (e) => {
      if ($('.card.dragging')) {
        e.preventDefault();
        saveLayoutFromDom();
      }
    });
  }

  // ---------- Family members ----------

  function memberOptions(select, selectedId) {
    if (!select) return;
    select.innerHTML = state.members
      .map((m) => `<option value="${esc(m.id)}"${m.id === selectedId ? ' selected' : ''}>${esc(m.name)}</option>`)
      .join('');
  }

  function renderMembers() {
    const list = $('#memberList');
    if (!state.members.length) {
      list.innerHTML = '<li class="muted small">No members yet. Add the first one above.</li>';
    } else {
      list.innerHTML = state.members.map((m) => {
        const count = state.events.filter((e) => e.memberId === m.id).length;
        return `<li class="member-row">
          <span class="swatch" style="background:${esc(m.color)};color:${esc(m.color)}"></span>
          <span class="member-name">${esc(m.name)}</span>
          <span class="member-count">${count} event${count === 1 ? '' : 's'}</span>
          <button class="row-btn" type="button" data-member-edit="${esc(m.id)}">Edit</button>
          <button class="row-btn danger-text" type="button" data-member-delete="${esc(m.id)}">Remove</button>
        </li>`;
      }).join('');
    }

    memberOptions($('#eventMember'), $('#eventMember')?.value);
    memberOptions($('#icsMember'), $('#icsMember')?.value);
    const legend = $('#calLegend');
    legend.innerHTML = state.members.map((m) =>
      `<span class="legend-chip"><span class="swatch" style="background:${esc(m.color)};color:${esc(m.color)}"></span>${esc(m.name)}</span>`
    ).join('');
    $$('[data-member-edit]', list).forEach((btn) => btn.addEventListener('click', () => openMemberDialog(btn.dataset.memberEdit)));
    $$('[data-member-delete]', list).forEach((btn) => btn.addEventListener('click', () => deleteMember(btn.dataset.memberDelete)));
  }

  function openMemberDialog(id = '') {
    const member = state.members.find((m) => m.id === id);
    $('#memberDialogTitle').textContent = member ? 'Edit family member' : 'Add family member';
    $('#editMemberId').value = member ? member.id : '';
    $('#editMemberName').value = member ? member.name : '';
    $('#editMemberColor').value = member ? member.color : DEMO_COLORS[state.members.length % DEMO_COLORS.length];
    $('#memberDialog').showModal();
    $('#editMemberName').focus();
  }

  function deleteMember(id) {
    const member = state.members.find((m) => m.id === id);
    if (!member) return;
    const count = state.events.filter((e) => e.memberId === id).length;
    if (!confirm(`Remove ${member.name}${count ? ` and their ${count} event${count === 1 ? '' : 's'}` : ''}?`)) return;
    state.members = state.members.filter((m) => m.id !== id);
    state.events = state.events.filter((e) => e.memberId !== id);
    save();
    renderMembers();
    renderCalendar();
    toast(`${member.name} removed`);
  }

  function wireMembers() {
    $('#memberForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#memberName').value.trim();
      if (!name) return;
      state.members.push({ id: uid('mem'), name, color: $('#memberColor').value });
      $('#memberName').value = '';
      save();
      renderMembers();
      renderCalendar();
      toast(`${name} added`);
    });

    $('#memberEditForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#editMemberId').value;
      const name = $('#editMemberName').value.trim();
      if (!name) return;
      if (id) {
        const member = state.members.find((m) => m.id === id);
        if (member) {
          member.name = name;
          member.color = $('#editMemberColor').value;
        }
      } else {
        state.members.push({ id: uid('mem'), name, color: $('#editMemberColor').value });
      }
      save();
      renderMembers();
      renderCalendar();
      $('#memberDialog').close();
      toast(id ? 'Member updated' : `${name} added`);
    });
    $('#memberCancel').addEventListener('click', () => $('#memberDialog').close());
  }

  // ---------- Calendar ----------

  let calCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let selectedDate = todayISO();
  let editingEventId = '';

  const eventsOn = (date) => state.events
    .filter((e) => e.date === date)
    .sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'));

  function renderCalendar() {
    const y = calCursor.getFullYear();
    const m = calCursor.getMonth();
    $('#calTitle').textContent = calCursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(y, m, 1 - offset);
    const today = todayISO();
    const cells = [];

    for (let i = 0; i < 42; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const dateStr = isoLocal(d);
      const evs = eventsOn(dateStr);
      const chips = evs.slice(0, 2).map((ev) => {
        const member = state.members.find((mm) => mm.id === ev.memberId);
        const color = member ? member.color : '#8a8f8d';
        const label = ev.start ? `${ev.start} ${ev.title}` : ev.title;
        return `<span class="event-chip" style="--chip:${esc(color)}" title="${esc(label)}">${esc(label)}</span>`;
      }).join('');
      const more = evs.length > 2 ? `<span class="more-chip">+${evs.length - 2} more</span>` : '';
      const outside = d.getMonth() !== m ? ' outside' : '';
      const sel = dateStr === selectedDate ? ' selected' : '';
      const isToday = dateStr === today ? ' today' : '';
      const label = `${fmtDate(dateStr, { weekday: 'long', day: 'numeric', month: 'long' })}, ${evs.length} event${evs.length === 1 ? '' : 's'}`;
      cells.push(`<button type="button" class="cal-cell${outside}${sel}${isToday}" data-date="${dateStr}" aria-label="${esc(label)}">
        <span class="day-number">${d.getDate()}</span>${chips}${more}
      </button>`);
    }

    const dows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      .map((d) => `<div class="cal-dow" aria-hidden="true">${d}</div>`).join('');
    $('#calGrid').innerHTML = dows + cells.join('');
    renderDayPanel();
  }

  function renderDayPanel() {
    const evs = eventsOn(selectedDate);
    $('#dayTitle').textContent = fmtDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' });
    const list = $('#dayEvents');
    if (!evs.length) {
      list.innerHTML = '<li class="muted small">No events. Add one below.</li>';
      return;
    }
    const map = membersById();
    list.innerHTML = evs.map((ev) => {
      const member = map[ev.memberId];
      const time = ev.start ? `${ev.start}${ev.end ? `–${ev.end}` : ''}` : 'All day';
      return `<li class="day-event">
        <span class="swatch" style="background:${esc(member ? member.color : '#8a8f8d')};color:${esc(member ? member.color : '#8a8f8d')}"></span>
        <div class="day-event-main">
          <div class="day-event-title">${esc(ev.title)}</div>
          <div class="day-event-meta">${esc(member ? member.name : 'Unassigned')} · ${esc(time)}${ev.notes ? ` · ${esc(ev.notes)}` : ''}</div>
        </div>
        <div class="day-event-actions">
          <button class="row-btn" type="button" data-event-edit="${esc(ev.id)}">Edit</button>
          <button class="row-btn danger-text" type="button" data-event-delete="${esc(ev.id)}">Delete</button>
        </div>
      </li>`;
    }).join('');
    $$('[data-event-edit]', list).forEach((btn) => btn.addEventListener('click', () => editEvent(btn.dataset.eventEdit)));
    $$('[data-event-delete]', list).forEach((btn) => btn.addEventListener('click', () => deleteEvent(btn.dataset.eventDelete)));
  }

  function openEventForm(ev = null) {
    editingEventId = ev ? ev.id : '';
    $('#eventForm').reset();
    $('#eventId').value = ev ? ev.id : '';
    $('#eventTitle').value = ev ? ev.title : '';
    $('#eventDate').value = ev ? ev.date : selectedDate;
    $('#eventStart').value = ev ? ev.start || '' : '';
    $('#eventEnd').value = ev ? ev.end || '' : '';
    $('#eventNotes').value = ev ? ev.notes || '' : '';
    memberOptions($('#eventMember'), ev ? ev.memberId : (state.members[0] && state.members[0].id));
    $('#eventDelete').hidden = !ev;
    $('#eventSummary').textContent = ev ? 'Edit event' : 'Add an event';
    $('#eventEditor').open = true;
    $('#eventTitle').focus();
  }

  function editEvent(id) {
    const ev = state.events.find((e) => e.id === id);
    if (ev) openEventForm(ev);
  }

  function deleteEvent(id) {
    const ev = state.events.find((e) => e.id === id);
    if (!ev) return;
    if (!confirm(`Delete “${ev.title}”?`)) return;
    state.events = state.events.filter((e) => e.id !== id);
    save();
    renderCalendar();
    if (editingEventId === id) {
      editingEventId = '';
      $('#eventEditor').open = false;
    }
    toast('Event deleted');
  }

  function wireCalendar() {
    $('#calPrev').addEventListener('click', () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
      renderCalendar();
    });
    $('#calNext').addEventListener('click', () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
      renderCalendar();
    });
    $('#calToday').addEventListener('click', () => {
      const now = new Date();
      calCursor = new Date(now.getFullYear(), now.getMonth(), 1);
      selectedDate = todayISO();
      renderCalendar();
    });

    $('#calGrid').addEventListener('click', (e) => {
      const cell = e.target.closest('.cal-cell');
      if (!cell) return;
      selectedDate = cell.dataset.date;
      const d = parseISO(selectedDate);
      if (d.getMonth() !== calCursor.getMonth() || d.getFullYear() !== calCursor.getFullYear()) {
        calCursor = new Date(d.getFullYear(), d.getMonth(), 1);
      }
      renderCalendar();
      openEventForm();
    });

    $('#eventForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = $('#eventTitle').value.trim();
      if (!title) return;
      const data = {
        title,
        memberId: $('#eventMember').value,
        date: $('#eventDate').value,
        start: $('#eventStart').value,
        end: $('#eventEnd').value,
        notes: $('#eventNotes').value.trim(),
      };
      if (editingEventId) {
        const ev = state.events.find((x) => x.id === editingEventId);
        if (ev) Object.assign(ev, data);
      } else {
        state.events.push({ id: uid('ev'), ...data });
      }
      save();
      selectedDate = data.date;
      editingEventId = '';
      $('#eventEditor').open = false;
      renderCalendar();
      toast('Event saved');
    });

    $('#eventCancel').addEventListener('click', () => {
      editingEventId = '';
      $('#eventEditor').open = false;
    });
    $('#eventDelete').addEventListener('click', () => {
      if (editingEventId) deleteEvent(editingEventId);
    });

    $('#icsFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = importICS(text, $('#icsMember').value || (state.members[0] && state.members[0].id));
        if (!imported) {
          toast('No events found in that file.');
        } else {
          save();
          renderCalendar();
          toast(`${imported} event${imported === 1 ? '' : 's'} imported`);
        }
      } catch (err) {
        console.error(err);
        toast('Could not read that .ics file.');
      }
      e.target.value = '';
    });
  }

  function icsDate(value) {
    const v = String(value || '').trim();
    let m = v.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: '' };
    m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
    if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
    m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: '' };
    return null;
  }

  function importICS(text, memberId) {
    const unfolded = String(text).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
    const blocks = unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || [];
    let added = 0;
    blocks.forEach((block) => {
      const field = (name) => {
        const re = new RegExp(`^${name}[^:\\r\\n]*:(.*)$`, 'mi');
        const hit = block.match(re);
        return hit ? hit[1].replace(/\\,/g, ',').replace(/\\n/gi, ' ').trim() : '';
      };
      const title = field('SUMMARY');
      const start = icsDate(field('DTSTART'));
      if (!title || !start) return;
      const end = icsDate(field('DTEND'));
      const duplicate = state.events.some((ev) => ev.title === title && ev.date === start.date && (ev.start || '') === (start.time || ''));
      if (duplicate) return;
      state.events.push({
        id: uid('ev'),
        memberId: memberId || (state.members[0] && state.members[0].id),
        title,
        date: start.date,
        start: start.time,
        end: end && end.date === start.date ? end.time : '',
        notes: field('LOCATION') ? `Location: ${field('LOCATION')}` : 'Imported from .ics',
      });
      added += 1;
    });
    return added;
  }

  // ---------- Google (optional, session-only token) ----------

  let googleToken = null;
  let tokenClient = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(s);
    });
  }

  function googleStatus(message) {
    $('#googleStatus').textContent = message;
    $('#googleDialogStatus').textContent = message;
  }

  function updateGoogleButtons() {
    const connected = Boolean(googleToken);
    $('#gmailImport').hidden = !connected;
    $('#gcalImport').hidden = !connected;
    $('#gmailConnect').textContent = connected ? 'Reconnect Gmail' : 'Connect Gmail';
    $('#googleCalBtn').textContent = connected ? 'Reconnect Google' : 'Connect Google';
  }

  async function connectGoogle() {
    const clientId = $('#googleClientId').value.trim();
    if (!clientId) {
      googleStatus('Paste an OAuth Client ID first.');
      return;
    }
    state.settings.clientId = clientId;
    save();
    try {
      await loadScript('https://accounts.google.com/gsi/client');
      if (!window.google || !google.accounts || !google.accounts.oauth2) {
        throw new Error('Google sign-in script unavailable');
      }
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: GOOGLE_SCOPES,
        callback: (resp) => {
          if (resp.error) {
            googleStatus(`Connection failed: ${resp.error}`);
            return;
          }
          googleToken = resp.access_token;
          googleStatus('Connected for this tab only. Tokens are never saved.');
          updateGoogleButtons();
          $('#googleDialog').close();
          toast('Google connected');
        },
      });
      googleStatus('Waiting for Google sign-in…');
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err) {
      console.error(err);
      googleStatus('Could not start Google sign-in. Check the Client ID and that this page origin is allowed.');
    }
  }

  async function googleFetch(url) {
    if (!googleToken) throw new Error('not-connected');
    const res = await fetch(url, { headers: { Authorization: `Bearer ${googleToken}` } });
    if (res.status === 401) {
      googleToken = null;
      updateGoogleButtons();
      googleStatus('Session expired. Connect again.');
      throw new Error('expired');
    }
    if (!res.ok) throw new Error(`Google API ${res.status}`);
    return res.json();
  }

  function ensureGoogleMember() {
    let member = state.members.find((m) => m.name === 'Google Calendar' && m.imported);
    if (!member) {
      member = { id: uid('mem'), name: 'Google Calendar', color: '#6b7280', imported: true };
      state.members.push(member);
      renderMembers();
    }
    return member;
  }

  async function importGoogleCalendar() {
    try {
      const member = ensureGoogleMember();
      const timeMin = new Date(Date.now() - 30 * 864e5).toISOString();
      const timeMax = new Date(Date.now() + 120 * 864e5).toISOString();
      const data = await googleFetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime&maxResults=250`);
      let added = 0;
      (data.items || []).forEach((item) => {
        if (!item.start || item.status === 'cancelled') return;
        const googleId = item.id;
        if (state.events.some((ev) => ev.googleId === googleId)) return;
        const startDate = item.start.date || (item.start.dateTime || '').slice(0, 10);
        if (!startDate) return;
        const startTime = item.start.dateTime ? item.start.dateTime.slice(11, 16) : '';
        const endTime = item.end && item.end.dateTime && item.end.dateTime.slice(0, 10) === startDate
          ? item.end.dateTime.slice(11, 16) : '';
        state.events.push({
          id: uid('ev'),
          googleId,
          memberId: member.id,
          title: item.summary || '(Untitled event)',
          date: startDate,
          start: startTime,
          end: endTime,
          notes: item.location ? `Location: ${item.location}` : 'Imported from Google Calendar',
        });
        added += 1;
      });
      save();
      renderCalendar();
      toast(added ? `${added} Google event${added === 1 ? '' : 's'} imported` : 'Google Calendar already up to date');
    } catch (err) {
      if (err.message !== 'expired') console.error(err);
      toast(err.message === 'expired' ? 'Google session expired. Reconnect.' : 'Could not import Google Calendar.');
    }
  }

  async function importGmail() {
    try {
      const list = await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8&q=is%3Aunread');
      const messages = list.messages || [];
      let added = 0;
      for (const msg of messages) {
        const id = `gmail-${msg.id}`;
        if (state.inbox.some((item) => item.id === id)) continue;
        const full = await googleFetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`);
        const headers = (full.payload && full.payload.headers) || [];
        const header = (name) => {
          const hit = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
          return hit ? hit.value : '';
        };
        state.inbox.unshift({
          id,
          source: 'gmail',
          from: header('From') || 'Unknown sender',
          subject: header('Subject') || '(No subject)',
          body: full.snippet || '',
          status: 'open',
        });
        added += 1;
      }
      save();
      renderInbox();
      toast(added ? `${added} unread message${added === 1 ? '' : 's'} imported` : 'No new unread messages');
    } catch (err) {
      if (err.message !== 'expired') console.error(err);
      toast(err.message === 'expired' ? 'Google session expired. Reconnect.' : 'Could not import Gmail.');
    }
  }

  function wireGoogle() {
    $('#googleDialog').addEventListener('close', () => {});
    $('#googleSaveConnect').addEventListener('click', connectGoogle);
    $('#googleClose').addEventListener('click', () => $('#googleDialog').close());
    $('#googleDisconnect').addEventListener('click', () => {
      googleToken = null;
      updateGoogleButtons();
      googleStatus('Disconnected. Imported items stay in this browser.');
      toast('Google disconnected');
    });
    const openDialog = () => {
      $('#googleClientId').value = state.settings.clientId || '';
      googleStatus(googleToken ? 'Connected for this tab only.' : 'Not connected.');
      $('#googleDialog').showModal();
      $('#googleClientId').focus();
    };
    $('#googleCalBtn').addEventListener('click', openDialog);
    $('#gmailConnect').addEventListener('click', openDialog);
    $('#gcalImport').addEventListener('click', importGoogleCalendar);
    $('#gmailImport').addEventListener('click', importGmail);
  }

  // ---------- Inbox ----------

  function renderInbox() {
    const list = $('#inboxList');
    const sorted = [...state.inbox].sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1));
    if (!sorted.length) {
      list.innerHTML = '<li class="muted small">Inbox is clear. Add a note below if something needs doing.</li>';
      return;
    }
    list.innerHTML = sorted.map((item) => {
      const source = item.source === 'gmail' ? 'Gmail' : item.source === 'demo' ? 'Demo' : 'Note';
      const badgeClass = item.source === 'gmail' ? 'gmail' : item.source === 'demo' ? 'demo' : '';
      return `<li class="inbox-item${item.status === 'done' ? ' done' : ''}">
        <div class="inbox-top">
          <span class="inbox-subject">${esc(item.subject)}</span>
          <span class="badge ${badgeClass}">${source}</span>
        </div>
        <div class="inbox-meta">${esc(item.from || '')}</div>
        <div class="inbox-body">${esc(item.body || '')}</div>
        <div class="inbox-actions">
          <button class="row-btn" type="button" data-inbox-toggle="${esc(item.id)}">${item.status === 'done' ? 'Reopen' : 'Mark done'}</button>
          <button class="row-btn danger-text" type="button" data-inbox-delete="${esc(item.id)}">Delete</button>
        </div>
      </li>`;
    }).join('');
    $$('[data-inbox-toggle]', list).forEach((btn) => btn.addEventListener('click', () => {
      const item = state.inbox.find((i) => i.id === btn.dataset.inboxToggle);
      if (!item) return;
      item.status = item.status === 'done' ? 'open' : 'done';
      save();
      renderInbox();
    }));
    $$('[data-inbox-delete]', list).forEach((btn) => btn.addEventListener('click', () => {
      const item = state.inbox.find((i) => i.id === btn.dataset.inboxDelete);
      if (!item || !confirm(`Delete “${item.subject}”?`)) return;
      state.inbox = state.inbox.filter((i) => i.id !== item.id);
      save();
      renderInbox();
    }));
  }

  function wireInbox() {
    $('#noteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const subject = $('#noteSubject').value.trim();
      if (!subject) return;
      state.inbox.unshift({
        id: uid('in'),
        source: 'note',
        from: $('#noteFrom').value.trim() || 'Household',
        subject,
        body: $('#noteBody').value.trim(),
        status: 'open',
      });
      $('#noteForm').reset();
      save();
      renderInbox();
      toast('Note saved');
    });
  }

  // ---------- Weather ----------

  const WMO = {
    0: ['☀️', 'Clear sky'], 1: ['🌤️', 'Mainly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'],
    45: ['🌫️', 'Fog'], 48: ['🌫️', 'Rime fog'], 51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'],
    55: ['🌦️', 'Heavy drizzle'], 61: ['🌧️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'],
    66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'], 71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'],
    75: ['❄️', 'Heavy snow'], 77: ['🌨️', 'Snow grains'], 80: ['🌦️', 'Rain showers'], 81: ['🌧️', 'Rain showers'],
    82: ['⛈️', 'Heavy showers'], 85: ['🌨️', 'Snow showers'], 86: ['❄️', 'Snow showers'],
    95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm with hail'], 99: ['⛈️', 'Thunderstorm with hail'],
  };
  const weatherInfo = (code) => WMO[code] || ['🌡️', 'Weather'];

  function renderWeather() {
    const box = $('#weatherNow');
    const fc = $('#weatherForecast');
    const cached = state.weather;
    if (!cached || !cached.data) {
      box.innerHTML = '<p class="muted small">Loading weather…</p>';
      fc.innerHTML = '';
      return;
    }
    const cur = cached.data.current;
    const daily = cached.data.daily;
    const [icon, label] = weatherInfo(cur.weather_code);
    box.innerHTML = `
      <div class="weather-icon" aria-hidden="true">${icon}</div>
      <div>
        <div class="weather-temp">${Math.round(cur.temperature_2m)}°C</div>
        <div class="weather-place">${esc(cached.city || state.settings.city)} <span class="weather-detail">· ${esc(label)}</span></div>
        <div class="weather-detail">Feels ${Math.round(cur.apparent_temperature)}°C · Humidity ${cur.relative_humidity_2m}% · Wind ${Math.round(cur.wind_speed_10m)} km/h</div>
        <div class="weather-detail">Updated ${new Date(cached.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div>
      </div>`;
    fc.innerHTML = (daily.time || []).slice(0, 5).map((date, i) => {
      const [di, dl] = weatherInfo(daily.weather_code[i]);
      return `<div class="forecast-day" title="${esc(dl)}">
        <span>${esc(fmtDate(date, { weekday: 'short' }))}</span>
        <span class="fd-icon" aria-hidden="true">${di}</span>
        <div><span class="fd-max">${Math.round(daily.temperature_2m_max[i])}°</span> <span class="fd-min">${Math.round(daily.temperature_2m_min[i])}°</span></div>
      </div>`;
    }).join('');
  }

  async function loadWeather(lat, lon, city) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;
    $('#weatherNow').innerHTML = '<p class="muted small">Fetching weather…</p>';
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Weather API ${res.status}`);
      const data = await res.json();
      state.weather = { data, city, at: Date.now() };
      state.settings.city = city;
      state.settings.lat = lat;
      state.settings.lon = lon;
      save();
      $('#cityInput').value = city;
      renderWeather();
    } catch (err) {
      console.error(err);
      $('#weatherNow').innerHTML = '<p class="muted small">Could not load weather. Check the connection and try again.</p>';
      toast('Weather unavailable right now');
    }
  }

  async function searchCity(name) {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
    if (!res.ok) throw new Error(`Geocoding ${res.status}`);
    const data = await res.json();
    const place = data.results && data.results[0];
    if (!place) throw new Error('not-found');
    return { lat: place.latitude, lon: place.longitude, city: [place.name, place.country].filter(Boolean).join(', ') };
  }

  function wireWeather() {
    $('#weatherForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#cityInput').value.trim();
      if (!name) return;
      try {
        const place = await searchCity(name);
        await loadWeather(place.lat, place.lon, place.city);
      } catch (err) {
        toast(err.message === 'not-found' ? 'City not found. Try a nearby larger town.' : 'Could not look up that city.');
      }
    });
    $('#weatherRefresh').addEventListener('click', () => {
      loadWeather(state.settings.lat, state.settings.lon, state.settings.city);
    });
    $('#geoBtn').addEventListener('click', () => {
      if (!navigator.geolocation) {
        toast('This browser has no location support.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude, 'My location'),
        () => toast('Location permission was refused. Type a city instead.'),
        { timeout: 10000 }
      );
    });
  }

  // ---------- Budget ----------

  const toDisplay = (amount, from) => (Number(amount) || 0) * RATES[from] / RATES[state.settings.displayCurrency];

  function renderBudget() {
    $('#currencySelect').value = state.settings.displayCurrency;
    $('#budgetCurrency').value = state.settings.displayCurrency;

    const income = state.budget.filter((b) => b.type === 'income').reduce((sum, b) => sum + toDisplay(b.amount, b.currency), 0);
    const expenses = state.budget.filter((b) => b.type === 'expense').reduce((sum, b) => sum + toDisplay(b.amount, b.currency), 0);
    const balance = income - expenses;
    $('#budgetTotals').innerHTML = `
      <div class="total"><span class="total-label">Income</span><span class="total-value pos">${fmtMoney(income, state.settings.displayCurrency)}</span></div>
      <div class="total"><span class="total-label">Expenses</span><span class="total-value neg">${fmtMoney(expenses, state.settings.displayCurrency)}</span></div>
      <div class="total"><span class="total-label">Balance</span><span class="total-value ${balance >= 0 ? 'pos' : 'neg'}">${fmtMoney(balance, state.settings.displayCurrency)}</span></div>`;

    const rows = [...state.budget].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const tbody = $('#budgetRows');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="muted small">No entries yet.</td></tr>';
    } else {
      tbody.innerHTML = rows.map((b) => {
        const converted = b.currency !== state.settings.displayCurrency
          ? `<div class="entry-sub">≈ ${fmtMoney(toDisplay(b.amount, b.currency), state.settings.displayCurrency)}</div>` : '';
        return `<tr>
          <td>${esc(fmtDate(b.date, { day: '2-digit', month: 'short' }))}</td>
          <td>${esc(b.label)}<div class="entry-sub">${esc(b.category)}</div></td>
          <td>${esc(b.category)}</td>
          <td class="amount ${b.type}">${b.type === 'income' ? '+' : '−'}${fmtMoney(Number(b.amount), b.currency)}${converted}</td>
          <td><button class="row-btn danger-text" type="button" data-budget-delete="${esc(b.id)}" aria-label="Delete ${esc(b.label)}">✕</button></td>
        </tr>`;
      }).join('');
    }
    $$('[data-budget-delete]', tbody).forEach((btn) => btn.addEventListener('click', () => {
      const row = state.budget.find((b) => b.id === btn.dataset.budgetDelete);
      if (!row || !confirm(`Delete “${row.label}”?`)) return;
      state.budget = state.budget.filter((b) => b.id !== row.id);
      save();
      renderBudget();
    }));

    const byCategory = {};
    state.budget.filter((b) => b.type === 'expense').forEach((b) => {
      byCategory[b.category] = (byCategory[b.category] || 0) + toDisplay(b.amount, b.currency);
    });
    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const max = entries.length ? entries[0][1] : 1;
    $('#budgetBreakdown').innerHTML = entries.length
      ? entries.map(([cat, value]) => `<div class="bar-row">
          <span>${esc(cat)}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${Math.max(3, (value / max) * 100).toFixed(1)}%"></span></span>
          <span class="bar-value">${fmtMoney(value, state.settings.displayCurrency)}</span>
        </div>`).join('')
      : '<p class="muted small">Add an expense to see the breakdown.</p>';
  }

  function wireBudget() {
    $('#budgetForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = Number($('#budgetAmount').value);
      const label = $('#budgetLabel').value.trim();
      if (!label || !Number.isFinite(amount) || amount <= 0) return;
      state.budget.push({
        id: uid('bu'),
        type: $('#budgetType').value,
        label,
        category: $('#budgetCategory').value,
        amount,
        currency: $('#budgetCurrency').value,
        date: $('#budgetDate').value || todayISO(),
      });
      $('#budgetForm').reset();
      $('#budgetDate').value = todayISO();
      $('#budgetCurrency').value = state.settings.displayCurrency;
      save();
      renderBudget();
      toast('Budget entry added');
    });

    $('#currencySelect').addEventListener('change', () => {
      state.settings.displayCurrency = $('#currencySelect').value;
      save();
      renderBudget();
    });
  }

  // ---------- Data portability ----------

  function exportData() {
    const payload = { ...state, exportedAt: new Date().toISOString(), note: 'Family Dashboard export. Contains browser data only; no OAuth tokens.' };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-dashboard-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  }

  function wireDataActions() {
    $('#exportBtn').addEventListener('click', exportData);
    $('#importFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!Array.isArray(parsed.members) || !Array.isArray(parsed.events) || !Array.isArray(parsed.budget)) {
          throw new Error('not a Family Dashboard file');
        }
        if (!confirm('Replace the data in this browser with the imported file?')) return;
        state = normalize(parsed);
        save();
        applyTheme();
        applyLayout();
        renderAll();
        toast('Data imported');
      } catch (err) {
        console.error(err);
        toast('That file did not look like a Family Dashboard backup.');
      }
      e.target.value = '';
    });

    $('#resetBtn').addEventListener('click', () => {
      if (!confirm('Reset everything to the clean demo data? Your local edits will be lost.')) return;
      state = seed();
      save();
      applyTheme();
      applyLayout();
      renderAll();
      loadWeather(state.settings.lat, state.settings.lon, state.settings.city);
      toast('Demo data restored');
    });

    $('#themeToggle').addEventListener('click', () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      save();
      applyTheme();
    });
  }

  // ---------- Startup ----------

  function renderAll() {
    renderMembers();
    renderCalendar();
    renderInbox();
    renderBudget();
    renderWeather();
    updateGoogleButtons();
  }

  function init() {
    $('#todayLine').textContent = new Date().toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    $('#budgetDate').value = todayISO();
    $('#repoLink').href = location.hostname.endsWith('github.io')
      ? 'https://github.com/JanVanHal/family-dashboard-local' : '#';

    wireCardChrome();
    wireMembers();
    wireCalendar();
    wireInbox();
    wireWeather();
    wireBudget();
    wireGoogle();
    wireDataActions();

    applyTheme();
    applyLayout();
    renderAll();

    const stale = !state.weather || Date.now() - state.weather.at > 30 * 60 * 1000;
    if (stale) loadWeather(state.settings.lat, state.settings.lon, state.settings.city);
  }

  init();
})();
