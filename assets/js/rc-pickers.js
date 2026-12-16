/* =========================================================
   RentCab.online – Modern form controls
   - <select data-rc-select>        → custom dropdown (icons + sub text)
   - <input data-rc-places>         → place search with suggestions
   - <input data-rc-datetime>       → custom date & time picker
   On phones the dropdown and date picker open as bottom sheets.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Place suggestions (edit / add places here) ---------- */
  const PLACES = [
    { n: 'Kolkata Airport (CCU)', s: 'Dum Dum, Kolkata', i: 'fa-plane-departure', p: 1 },
    { n: 'Howrah Station', s: 'Howrah', i: 'fa-train', p: 1 },
    { n: 'Sealdah Station', s: 'Kolkata', i: 'fa-train', p: 1 },
    { n: 'Salt Lake', s: 'Bidhannagar, Kolkata', i: 'fa-building', p: 1 },
    { n: 'New Town', s: 'Rajarhat, Kolkata', i: 'fa-building' },
    { n: 'Park Street', s: 'Kolkata', i: 'fa-city' },
    { n: 'Esplanade', s: 'Kolkata', i: 'fa-city' },
    { n: 'Behala', s: 'Kolkata', i: 'fa-city' },
    { n: 'Garia', s: 'Kolkata', i: 'fa-city' },
    { n: 'Dum Dum', s: 'Kolkata', i: 'fa-city' },
    { n: 'Digha', s: 'Purba Medinipur · Beach', i: 'fa-umbrella-beach', p: 1 },
    { n: 'Mandarmani', s: 'Purba Medinipur · Beach', i: 'fa-umbrella-beach' },
    { n: 'Tajpur', s: 'Purba Medinipur · Beach', i: 'fa-umbrella-beach' },
    { n: 'Shankarpur', s: 'Purba Medinipur · Beach', i: 'fa-umbrella-beach' },
    { n: 'Darjeeling', s: 'North Bengal · Hills', i: 'fa-mountain-sun', p: 1 },
    { n: 'Kalimpong', s: 'North Bengal · Hills', i: 'fa-mountain-sun' },
    { n: 'Mirik', s: 'North Bengal · Hills', i: 'fa-mountain-sun' },
    { n: 'Siliguri', s: 'North Bengal', i: 'fa-city', p: 1 },
    { n: 'NJP Station', s: 'New Jalpaiguri, Siliguri', i: 'fa-train' },
    { n: 'Bagdogra Airport (IXB)', s: 'Siliguri', i: 'fa-plane-departure' },
    { n: 'Gangtok', s: 'Sikkim', i: 'fa-mountain-sun' },
    { n: 'Shantiniketan', s: 'Birbhum', i: 'fa-landmark', p: 1 },
    { n: 'Tarapith', s: 'Birbhum · Temple', i: 'fa-place-of-worship' },
    { n: 'Mayapur', s: 'Nadia · Temple', i: 'fa-place-of-worship' },
    { n: 'Bishnupur', s: 'Bankura · Heritage', i: 'fa-landmark' },
    { n: 'Durgapur', s: 'Paschim Bardhaman', i: 'fa-industry' },
    { n: 'Asansol', s: 'Paschim Bardhaman', i: 'fa-industry' },
    { n: 'Haldia', s: 'Purba Medinipur', i: 'fa-industry' },
    { n: 'Sundarbans (Godkhali)', s: 'South 24 Parganas', i: 'fa-tree' },
    { n: 'Gangasagar', s: 'South 24 Parganas · Pilgrimage', i: 'fa-place-of-worship' },
    { n: 'Puri', s: 'Odisha · Beach & Temple', i: 'fa-umbrella-beach' }
  ];

  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const isMobile = () => window.matchMedia('(max-width: 767.98px)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- One popup open at a time ---------- */
  let current = null;            // { anchor, close }
  let backdrop = null;

  function getBackdrop() {
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'rc-backdrop';
      backdrop.addEventListener('click', closeAll);
      document.body.appendChild(backdrop);
    }
    return backdrop;
  }
  function closeAll() { if (current) current.close(); }
  // On phones a sheet is moved to <body>, so it sits above the backdrop and is
  // not trapped by a parent's transform / z-index (that is what broke it before).
  function mount(pop, home) {
    pop._home = home;
    const target = isMobile() && pop.classList.contains('rc-sheet') ? document.body : home;
    if (pop.parentNode !== target) {
      target.appendChild(pop);
      void pop.offsetHeight;                 // restart the slide-in transition
    }
  }
  function opened(anchor, close, sheet, pop) {
    if (current && current.anchor !== anchor) current.close();
    current = { anchor, close, pop };
    anchor.classList.add('rc-open');
    if (sheet && isMobile()) {
      getBackdrop().classList.add('show');
      document.body.classList.add('rc-sheet-open');
    }
  }
  function closed(anchor) {
    anchor.classList.remove('rc-open');
    if (current && current.anchor === anchor) current = null;
    backdrop?.classList.remove('show');
    document.body.classList.remove('rc-sheet-open');
  }
  document.addEventListener('mousedown', (e) => {
    if (current && !current.anchor.contains(e.target) && !current.pop?.contains(e.target) && !e.target.closest('.rc-backdrop')) closeAll();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) closeAll(); });
  // Close on real width changes only (phone keyboards change just the height)
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    closeAll();
    if (!isMobile()) $$('body > .rc-pop').forEach((p) => p._home?.appendChild(p));
  });

  // Open above / align right when there is no room
  function place(anchor, pop) {
    pop.classList.remove('drop-up', 'align-right');
    if (isMobile() && pop.classList.contains('rc-sheet')) return;
    const r = anchor.getBoundingClientRect();
    const need = pop.offsetHeight + 16;
    const below = window.innerHeight - r.bottom;
    const above = r.top - (document.getElementById('mainNav')?.offsetHeight || 0);
    if (below < need && above >= need) pop.classList.add('drop-up');
    // no room on either side: keep it below and scroll the page just enough to show it
    else if (below < need) window.scrollBy({ top: need - below, behavior: 'smooth' });
    if (r.left + pop.offsetWidth > document.documentElement.clientWidth - 12) pop.classList.add('align-right');
  }

  function sheetHead(title) {
    return `<div class="rc-sheet-head"><strong class="rc-head">${esc(title)}</strong>
      <button type="button" class="dtp-nav rc-sheet-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>`;
  }
  function labelFor(el) {
    return (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent.trim()) || 'Select';
  }

  /* =========================================================
     1. Custom select
     ========================================================= */
  function enhanceSelect(sel) {
    if (sel.dataset.rcReady) return;
    sel.dataset.rcReady = '1';

    const wrap = document.createElement('div');
    wrap.className = 'rc-select';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('rc-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    const title = labelFor(sel);
    const trig = document.createElement('button');
    trig.type = 'button';
    trig.className = 'form-control rc-select-trigger';
    trig.setAttribute('aria-haspopup', 'listbox');
    trig.setAttribute('aria-expanded', 'false');
    if (sel.id) {
      trig.id = sel.id + 'Btn';
      const lab = document.querySelector(`label[for="${sel.id}"]`);
      if (lab) lab.htmlFor = trig.id;
    }
    trig.innerHTML = '<span class="rc-select-value"></span><i class="fa-solid fa-chevron-down rc-chevron"></i>';

    const pop = document.createElement('div');
    pop.className = 'rc-pop rc-sheet rc-dropdown';
    pop.innerHTML = sheetHead(title) + '<ul class="rc-options list-unstyled" role="listbox"></ul>';
    const list = pop.querySelector('ul');
    list.setAttribute('aria-label', title);

    list.innerHTML = Array.from(sel.options).map((o) => `
      <li class="rc-option" role="option" tabindex="-1" data-value="${esc(o.value)}">
        ${o.dataset.icon ? `<span class="opt-icon"><i class="fa-solid ${esc(o.dataset.icon)}"></i></span>` : ''}
        <span class="opt-text"><span class="opt-label">${esc(o.text)}</span>${o.dataset.sub ? `<span class="opt-sub">${esc(o.dataset.sub)}</span>` : ''}</span>
        <i class="fa-solid fa-check opt-check"></i>
      </li>`).join('');
    wrap.append(trig, pop);

    const items = () => $$('.rc-option', list);
    const sync = () => {
      const o = sel.options[sel.selectedIndex];
      // show the option icon only when the field has no icon of its own
      const showIcon = o && o.dataset.icon && !wrap.closest('.rc-input');
      trig.querySelector('.rc-select-value').innerHTML = o
        ? (showIcon ? `<i class="fa-solid ${esc(o.dataset.icon)} text-rc-primary me-2"></i>` : '') + esc(o.text)
        : '';
      items().forEach((li) => {
        const on = li.dataset.value === sel.value;
        li.classList.toggle('selected', on);
        li.setAttribute('aria-selected', on);
      });
    };
    const close = () => {
      pop.classList.remove('show');
      trig.setAttribute('aria-expanded', 'false');
      closed(wrap);
    };
    const open = () => {
      mount(pop, wrap);
      opened(wrap, close, true, pop);
      pop.classList.add('show');
      trig.setAttribute('aria-expanded', 'true');
      place(wrap, pop);
      (list.querySelector('.selected') || items()[0])?.focus({ preventScroll: true });
    };
    const choose = (v) => {
      sel.value = v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      close();
      trig.focus({ preventScroll: true });
    };

    trig.addEventListener('click', () => (pop.classList.contains('show') ? close() : open()));
    trig.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.rc-option');
      if (li) choose(li.dataset.value);
    });
    list.addEventListener('keydown', (e) => {
      const all = items();
      const i = all.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); all[Math.max(i - 1, 0)].focus(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) choose(all[i].dataset.value); }
      else if (e.key === 'Tab') close();
    });
    pop.querySelector('.rc-sheet-close').addEventListener('click', close);
    sel.addEventListener('change', sync);
    sel.form?.addEventListener('reset', () => setTimeout(sync));
    sync();
  }

  /* =========================================================
     2. Place search
     ========================================================= */
  function enhancePlaces(input) {
    if (input.dataset.rcReady) return;
    input.dataset.rcReady = '1';
    const anchor = input.parentElement;
    anchor.classList.add('rc-anchor');
    input.removeAttribute('list');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');

    const pop = document.createElement('div');
    pop.className = 'rc-pop rc-places';
    pop.innerHTML = '<div class="rc-pop-title"></div><ul class="rc-options list-unstyled" role="listbox"></ul>';
    anchor.appendChild(pop);
    const list = pop.querySelector('ul');
    const titleEl = pop.querySelector('.rc-pop-title');
    let active = -1;

    const mark = (text, q) => {
      if (!q) return esc(text);
      const i = text.toLowerCase().indexOf(q);
      return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
    };

    const render = () => {
      const raw = input.value.trim();
      const q = raw.toLowerCase();
      const found = q
        ? PLACES.filter((p) => (p.n + ' ' + p.s).toLowerCase().includes(q)).slice(0, 7)
        : PLACES.filter((p) => p.p);
      titleEl.innerHTML = q ? '<i class="fa-solid fa-magnifying-glass me-1"></i> Suggestions' : '<i class="fa-solid fa-fire me-1"></i> Popular places';
      let html = found.map((p) => `
        <li class="rc-option" role="option" data-value="${esc(p.n)}">
          <span class="opt-icon"><i class="fa-solid ${p.i}"></i></span>
          <span class="opt-text"><span class="opt-label">${mark(p.n, q)}</span><span class="opt-sub">${esc(p.s)}</span></span>
        </li>`).join('');
      if (q && !found.some((p) => p.n.toLowerCase() === q)) {
        html += `
        <li class="rc-option rc-option-custom" role="option" data-value="${esc(raw)}">
          <span class="opt-icon"><i class="fa-solid fa-location-crosshairs"></i></span>
          <span class="opt-text"><span class="opt-label">Use “${esc(raw)}”</span><span class="opt-sub">Your exact address / landmark</span></span>
        </li>`;
      }
      list.innerHTML = html;
      active = -1;
    };
    const setActive = (i) => {
      const all = $$('.rc-option', list);
      if (!all.length) return;
      active = (i + all.length) % all.length;
      all.forEach((li, k) => li.classList.toggle('active', k === active));
      all[active].scrollIntoView({ block: 'nearest' });
    };
    const close = () => {
      pop.classList.remove('show');
      input.setAttribute('aria-expanded', 'false');
      closed(anchor);
    };
    const open = () => {
      render();
      if (!list.children.length) return close();
      opened(anchor, close, false, pop);
      pop.classList.add('show');
      input.setAttribute('aria-expanded', 'true');
      place(anchor, pop);
    };
    const choose = (v) => {
      input.value = v;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    };

    input.addEventListener('focus', open);
    input.addEventListener('click', () => { if (!pop.classList.contains('show')) open(); });
    input.addEventListener('input', open);
    input.addEventListener('keydown', (e) => {
      const isOpen = pop.classList.contains('show');
      if (e.key === 'ArrowDown') { e.preventDefault(); isOpen ? setActive(active + 1) : open(); }
      else if (e.key === 'ArrowUp' && isOpen) { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' && isOpen && active >= 0) {
        e.preventDefault();
        choose($$('.rc-option', list)[active].dataset.value);
      } else if (e.key === 'Tab') close();
    });
    list.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.rc-option');
      if (li) choose(li.dataset.value);
    });
  }

  /* =========================================================
     3. Date & time picker
     ========================================================= */
  const PERIODS = [
    { k: 'early', label: 'Early', icon: 'fa-moon', from: 0, to: 330 },
    { k: 'morning', label: 'Morning', icon: 'fa-mug-hot', from: 360, to: 690 },
    { k: 'afternoon', label: 'Noon', icon: 'fa-sun', from: 720, to: 990 },
    { k: 'evening', label: 'Evening', icon: 'fa-cloud-moon', from: 1020, to: 1410 }
  ];
  const WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const pad = (n) => String(n).padStart(2, '0');
  const dayOnly = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const timeLabel = (m) => {
    const h = Math.floor(m / 60), mm = m % 60;
    return `${((h + 11) % 12) + 1}:${pad(mm)} ${h < 12 ? 'AM' : 'PM'}`;
  };
  // earliest bookable time = now + 30 min, rounded up to the next half hour
  const minDateTime = () => {
    const d = new Date(Date.now() + 30 * 60000);
    d.setSeconds(0, 0);
    d.setMinutes(d.getMinutes() <= 30 ? 30 : 60);
    return d;
  };

  function enhanceDateTime(input) {
    if (input.dataset.rcReady) return;
    input.dataset.rcReady = '1';
    const anchor = input.parentElement;
    anchor.classList.add('rc-anchor');
    input.type = 'text';
    input.setAttribute('inputmode', 'none');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('aria-haspopup', 'dialog');
    input.classList.add('rc-dt-input');
    if (!input.placeholder) input.placeholder = 'Select date & time';

    const st = { date: null, time: null, view: dayOnly(new Date()), period: 'morning' };

    const pop = document.createElement('div');
    pop.className = 'rc-pop rc-sheet rc-dtp';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Choose pickup date and time');
    pop.innerHTML = `
      <div class="dtp-head">
        <div><small>${esc(labelFor(input))}</small><strong class="dtp-summary">Pick a date</strong></div>
        <button type="button" class="dtp-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="dtp-body">
        <div class="dtp-cal">
          <div class="dtp-quick"></div>
          <div class="dtp-month">
            <button type="button" class="dtp-nav" data-nav="-1" aria-label="Previous month"><i class="fa-solid fa-chevron-left"></i></button>
            <strong class="dtp-month-label"></strong>
            <button type="button" class="dtp-nav" data-nav="1" aria-label="Next month"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
          <div class="dtp-week">${WEEK.map((w) => `<span>${w}</span>`).join('')}</div>
          <div class="dtp-days"></div>
        </div>
        <div class="dtp-time">
          <div class="dtp-time-title"><i class="fa-regular fa-clock me-1"></i> Pickup time</div>
          <div class="dtp-periods">${PERIODS.map((p) => `<button type="button" class="dtp-period" data-period="${p.k}"><i class="fa-solid ${p.icon}"></i>${p.label}</button>`).join('')}</div>
          <div class="dtp-slots"></div>
        </div>
      </div>
      <div class="dtp-foot">
        <button type="button" class="dtp-clear">Clear</button>
        <button type="button" class="btn-rc btn-rc-sm dtp-ok" disabled>Confirm <span class="btn-icon"><i class="fa-solid fa-check"></i></span></button>
      </div>`;
    anchor.appendChild(pop);

    const q = (s) => pop.querySelector(s);
    const maxDay = dayOnly(new Date(Date.now() + 180 * 86400000));

    const slotDisabled = (m) => {
      if (!st.date) return false;
      const min = minDateTime();
      if (dayOnly(st.date) < dayOnly(min)) return true;
      return sameDay(st.date, min) && m < min.getHours() * 60 + min.getMinutes();
    };
    const firstOpenPeriod = () => PERIODS.find((p) => {
      for (let m = p.from; m <= p.to; m += 30) if (!slotDisabled(m)) return true;
      return false;
    });

    const renderQuick = () => {
      const minDay = dayOnly(minDateTime());
      const base = dayOnly(new Date());
      q('.dtp-quick').innerHTML = [0, 1, 2].map((k) => {
        const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k);
        const name = k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' });
        return `<button type="button" class="dtp-chip${sameDay(d, st.date) ? ' active' : ''}" data-day="${d.getTime()}" ${d < minDay ? 'disabled' : ''}>${name}</button>`;
      }).join('');
    };
    const renderDays = () => {
      const y = st.view.getFullYear(), m = st.view.getMonth();
      const first = new Date(y, m, 1).getDay();
      const count = new Date(y, m + 1, 0).getDate();
      const minDay = dayOnly(minDateTime());
      const today = dayOnly(new Date());
      let html = '<span></span>'.repeat(first);
      for (let d = 1; d <= count; d++) {
        const dt = new Date(y, m, d);
        const cls = ['dtp-day'];
        if (sameDay(dt, today)) cls.push('today');
        if (sameDay(dt, st.date)) cls.push('selected');
        const off = dt < minDay || dt > maxDay;
        html += `<button type="button" class="${cls.join(' ')}" data-day="${dt.getTime()}" ${off ? 'disabled' : ''} aria-label="${dt.toDateString()}">${d}</button>`;
      }
      q('.dtp-days').innerHTML = html;
      q('.dtp-month-label').textContent = st.view.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const cur = new Date(today.getFullYear(), today.getMonth(), 1);
      q('[data-nav="-1"]').disabled = st.view <= cur;
      q('[data-nav="1"]').disabled = new Date(y, m + 1, 1) > maxDay;
    };
    const renderSlots = () => {
      const p = PERIODS.find((x) => x.k === st.period);
      $$('.dtp-period', pop).forEach((b) => b.classList.toggle('active', b.dataset.period === st.period));
      let html = '';
      for (let m = p.from; m <= p.to; m += 30) {
        html += `<button type="button" class="dtp-slot${st.time === m ? ' selected' : ''}" data-time="${m}" ${slotDisabled(m) ? 'disabled' : ''}>${timeLabel(m)}</button>`;
      }
      q('.dtp-slots').innerHTML = html;
    };
    const renderSummary = () => {
      const d = st.date ? st.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
      const t = st.time != null ? timeLabel(st.time) : '';
      q('.dtp-summary').textContent = d && t ? `${d} · ${t}` : d ? `${d} · pick a time` : t ? `Pick a date · ${t}` : 'Pick a date';
      q('.dtp-ok').disabled = !(d && t);
    };
    const render = () => { renderQuick(); renderDays(); renderSlots(); renderSummary(); };

    const pickDay = (ms) => {
      st.date = new Date(+ms);
      st.view = new Date(st.date.getFullYear(), st.date.getMonth(), 1);
      if (st.time != null && slotDisabled(st.time)) st.time = null;
      const cur = PERIODS.find((x) => x.k === st.period);
      let curOpen = false;
      for (let m = cur.from; m <= cur.to; m += 30) if (!slotDisabled(m)) curOpen = true;
      if (!curOpen) st.period = (firstOpenPeriod() || cur).k;
      render();
    };

    const close = () => {
      pop.classList.remove('show');
      closed(anchor);
    };
    const open = () => {
      if (pop.classList.contains('show')) return;
      if (!st.date) st.view = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      if (st.time == null && !st.date) {
        const h = new Date().getHours();
        st.period = h < 6 ? 'early' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
      }
      render();
      mount(pop, anchor);
      opened(anchor, close, true, pop);
      pop.classList.add('show');
      place(anchor, pop);
    };
    const confirm = () => {
      if (!st.date || st.time == null) return;
      const d = st.date;
      input.dataset.iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(Math.floor(st.time / 60))}:${pad(st.time % 60)}`;
      input.value = `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${timeLabel(st.time)}`;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    };
    const clear = () => {
      st.date = null; st.time = null;
      input.value = '';
      delete input.dataset.iso;
      render();
    };

    pop.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.day) pickDay(b.dataset.day);
      else if (b.dataset.nav) { st.view = new Date(st.view.getFullYear(), st.view.getMonth() + +b.dataset.nav, 1); renderDays(); }
      else if (b.dataset.period) { st.period = b.dataset.period; renderSlots(); }
      else if (b.dataset.time) { st.time = +b.dataset.time; renderSlots(); renderSummary(); }
      else if (b.classList.contains('dtp-ok')) confirm();
      else if (b.classList.contains('dtp-clear')) clear();
      else if (b.classList.contains('dtp-close')) close();
    });

    input.addEventListener('click', open);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' || e.key === 'Escape') return;
      e.preventDefault();                      // typing is not allowed, use the picker
      if (['Enter', ' ', 'ArrowDown'].includes(e.key)) open();
    });
    input.addEventListener('paste', (e) => e.preventDefault());
    input.form?.addEventListener('reset', () => setTimeout(clear));
  }

  /* ---------- Init ---------- */
  function init(root = document) {
    $$('select[data-rc-select]', root).forEach(enhanceSelect);
    $$('input[data-rc-places]', root).forEach(enhancePlaces);
    $$('input[data-rc-datetime]', root).forEach(enhanceDateTime);
  }
  window.RCPickers = { init, close: closeAll };
  init();
})();
