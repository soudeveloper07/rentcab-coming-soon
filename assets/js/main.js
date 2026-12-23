/* =========================================================
   RentCab.online – Site Scripts (all pages)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Clean URLs: hide ".html" in the address bar (no server config) ----------
     about.html -> /about, index.html -> /. Links in the pages still point to the
     real .html files, so the site works on any static host. If a visitor reloads or
     shares the clean URL, 404.html sends them to the right page.
     Skipped for file:// and localhost so local preview / live reload keeps working. */

/* ---------- Clean URLs: keep services.html visible ---------- */
(function cleanUrl() {
  const local = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', ''].includes(location.hostname);

  // Keep services.html unchanged; clean all other HTML URLs
  if (
    local ||
    /\/services\.html$/i.test(location.pathname) ||
    !/\.html$/i.test(location.pathname) ||
    /\/404\.html$/i.test(location.pathname)
  ) return;

  const clean = location.pathname
    .replace(/(^|\/)index\.html$/i, '$1')
    .replace(/\.html$/i, '');

  try {
    history.replaceState(
      history.state,
      '',
      (clean || '/') + location.search + location.hash
    );
  } catch (e) {
    // Keep the original .html URL
  }
})();

  /* ---------- Business settings ---------- */
  // const WHATSAPP_NUMBER = '918116427064'; 
  const WHATSAPP_NUMBER = '918116427064';                 // +918116427064 (no "+" or spaces)
  // const ENQUIRY_EMAIL = 'rentcabonline@gmail.com';   // enquiries are also sent here
  const ENQUIRY_EMAIL = 'rentcabonline@gmail.com';
  const OFFER_END = new Date('2027-01-01T23:59:59');      // Christmas offer end (top bar countdown)
  const OFFER_LABEL = 'Christmas Offer (up to 25% off)';  // added to booking messages
  const PHONE_DISPLAY = '+918116427064';

  // Supabase — every booking / enquiry is saved to the "bookings" table.
  // The publishable key is meant to be public; the table only allows inserts (RLS).
  // Never put the secret / service_role key here.
  const SUPABASE_URL = 'https://wjimwgfapjqobzamaxxk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_GNUAc68UgGSO2sMgiwHkiw_bKXAgiia';

  const CAR_IMG = 'assets/images/cars/';

  /* ---------- Cab list (edit prices / cars here) ----------
     Car photos live in assets/images/cars/ — set image: CAR_IMG + 'file-name.png' */
  const FLEET = [
    { name: 'Maruti WagonR',        type: 'hatchback', label: 'Hatchback', seats: 4, bags: 2, perKm: 10, local: 1599, rating: 4.7, image: CAR_IMG + 'White_WagonR_on_Scenic_Mountain_Road-1.png' },
    { name: 'Maruti Swift',         type: 'hatchback', label: 'Hatchback', seats: 4, bags: 2, perKm: 10, local: 1699, rating: 4.8, image: CAR_IMG + 'White_Swift_by_the_Seaside-5.png' },
    { name: 'Maruti Swift Dzire',   type: 'sedan',     label: 'Sedan',     seats: 4, bags: 3, perKm: 12, local: 1999, rating: 4.9, image: CAR_IMG + 'RentCab_Swift_Dzire_Highway_Drive-6.png' },
    { name: 'Honda Amaze',          type: 'sedan',     label: 'Sedan',     seats: 4, bags: 3, perKm: 12, local: 2099, rating: 4.8, image: CAR_IMG + 'Honda_Amaze_on_a_Scenic_Country_Road-7.png' },
    { name: 'Maruti Ertiga',        type: 'suv',       label: 'MUV',       seats: 6, bags: 3, perKm: 15, local: 2599, rating: 4.8, image: CAR_IMG + 'Ertiga_Road_Trip_Through_Mountain_Scenery-8.png' },
    { name: 'Toyota Innova Crysta', type: 'suv',       label: 'SUV',       seats: 7, bags: 4, perKm: 18, local: 3299, rating: 4.9, image: CAR_IMG + 'RentCab_Innova_Crysta_Coastal_Drive.png' },
    { name: 'Mahindra Scorpio',     type: 'suv',       label: 'SUV',       seats: 7, bags: 3, perKm: 16, local: 2999, rating: 4.7, image: CAR_IMG + 'Scorpio_SUV_at_Sunset_Mountains-9.png' }
  ];

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Block "Inspect" shortcuts and right-click (deterrent only) ----------
     Stops right-click, F12, Ctrl+Shift+I / J / C / K, Ctrl+U and the macOS
     Cmd+Option+I / J / C / U shortcuts. It cannot fully hide the code: the
     browser menu, disabling JavaScript or a "view-source:" link still work.
     Right-click is blocked only for mouse users, so phone users can still
     long-press to copy a number or open a link. */
  if (matchMedia('(pointer: fine)').matches) {
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  document.addEventListener('keydown', (e) => {
    const code = e.code;
    const ctrl = e.ctrlKey || e.metaKey;
    const blocked =
      e.key === 'F12' ||
      (ctrl && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK'].includes(code)) || // DevTools, console, element picker
      (e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].includes(code)) || // macOS DevTools / source
      (ctrl && !e.shiftKey && !e.altKey && code === 'KeyU');                         // View page source
    if (blocked) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  const rupee = (n) => '₹' + n.toLocaleString('en-IN');
  const params = new URLSearchParams(location.search);
  const val = (sel) => ($(sel)?.value || '').trim();
  if (params.get('offer')) sessionStorage.setItem('rc-offer', OFFER_LABEL);
  const offerLine = () => (sessionStorage.getItem('rc-offer') ? `Offer: ${sessionStorage.getItem('rc-offer')}` : '');

  /* ---------- Send helpers (WhatsApp + Email) ---------- */
  function sendWhatsApp(text) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
  function sendEmail(subject, text) {
    location.href = `mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }

  /* ---------- Save to Supabase ----------
     Runs in the background and never blocks WhatsApp / email: if saving fails,
     the customer's message still goes out. Not awaited on purpose — window.open
     must run straight from the click or the browser blocks the popup. */
  function saveBooking(row) {
    const when = row.pickup_at ? new Date(row.pickup_at) : null;   // "YYYY-MM-DDTHH:mm" in the visitor's local time
    const body = { ...row, pickup_at: when && !isNaN(when) ? when.toISOString() : null, offer: sessionStorage.getItem('rc-offer') || null };
    Object.keys(body).forEach((k) => { if (body[k] === '') body[k] = null; });
    fetch(`${SUPABASE_URL}/rest/v1/bookings`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(body)
    })
      .then((r) => { if (!r.ok) r.text().then((t) => console.warn('Booking not saved:', r.status, t)); })
      .catch((err) => console.warn('Booking not saved:', err));
  }

  /* ---------- Toast helper ---------- */
  function showToast(msg) {
    const el = $('#rcToast');
    if (!el || !window.bootstrap) return;
    $('#rcToastMsg').textContent = msg;
    bootstrap.Toast.getOrCreateInstance(el, { delay: 4000 }).show();
  }

  /* ---------- Preloader ---------- */
  window.addEventListener('load', () => {
    const p = $('#preloader');
    if (p) setTimeout(() => p.classList.add('hide'), 300);
  });

  /* ---------- Theme toggle (light / dark) ---------- */
  const root = document.documentElement;
  $('#themeToggle')?.addEventListener('click', () => {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', t);
    root.setAttribute('data-bs-theme', t);
    localStorage.setItem('rc-theme', t);
  });

  /* ---------- Navbar + back-to-top ---------- */
  const nav = $('#mainNav');
  const backTop = $('#backToTop');
  function onScroll() {
    const y = window.scrollY;
    nav?.classList.toggle('scrolled', y > 20);
    backTop?.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Close the mobile menu after a link is tapped
  $$('#navMenu a:not(.dropdown-toggle)').forEach((a) => {
    a.addEventListener('click', () => {
      const menu = $('#navMenu');
      if (menu?.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menu).hide();
    });
  });

  /* ---------- Promo countdown ---------- */
  const cdDays = $('[data-cd="days"]');
  if (cdDays && new Date() > OFFER_END) $('.promo-bar')?.classList.add('d-none');
  else if (cdDays) {
    const cd = { hours: $('[data-cd="hours"]'), mins: $('[data-cd="mins"]'), secs: $('[data-cd="secs"]') };
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let diff = Math.max(0, OFFER_END - new Date());
      const d = Math.floor(diff / 86400000); diff %= 86400000;
      const h = Math.floor(diff / 3600000); diff %= 3600000;
      cdDays.textContent = pad(d);
      cd.hours.textContent = pad(h);
      cd.mins.textContent = pad(Math.floor(diff / 60000));
      cd.secs.textContent = pad(Math.floor((diff % 60000) / 1000));
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Cab cards ---------- */
  const bookingForm = $('#bookingForm');
  let selectedCar = params.get('car') || '';

  function carCard(c) {
    // On the home page the button scrolls to the form; on other pages it opens the home page form
    const bookHref = bookingForm ? '#booking' : `index.html?car=${encodeURIComponent(c.name)}#booking`;
    return `
      <article class="car-card">
        <div class="car-thumb">
          <img src="${c.image}" alt="${c.name} cab with driver" loading="lazy">
          <span class="car-type px-3 py-1">${c.label}</span>
          <button class="car-fav" type="button" aria-label="Save ${c.name}"><i class="fa-regular fa-heart"></i></button>
          <span class="driver-badge px-3 py-1"><i class="fa-solid fa-user-tie me-1"></i>Driver Included</span>
        </div>
        <div class="p-4">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
            <h5 class="mb-0">${c.name}</h5>
            <span class="car-rating text-nowrap"><i class="fa-solid fa-star"></i> ${c.rating}</span>
          </div>
          <ul class="car-specs list-unstyled row g-2 mb-3">
            <li class="col-6"><i class="fa-solid fa-user-group"></i> ${c.seats} Seats</li>
            <li class="col-6"><i class="fa-solid fa-suitcase-rolling"></i> ${c.bags} Bags</li>
            <li class="col-6"><i class="fa-solid fa-snowflake"></i> AC</li>
            <li class="col-6"><i class="fa-solid fa-gas-pump"></i> Fuel Incl.</li>
          </ul>
          <div class="fare-row d-flex justify-content-between align-items-center pt-3">
            <div>
              <div class="price">${rupee(c.perKm)}<small>/km</small></div>
              <small class="text-rc-muted">Local 8 Hrs: ${rupee(c.local)}</small>
            </div>
            <a href="${bookHref}" class="btn-circle" data-book-car="${c.name}" aria-label="Book ${c.name}"><i class="fa-solid fa-arrow-right"></i></a>
          </div>
        </div>
      </article>`;
  }

  // Home page = slider (#fleetSlider), Cabs page = grid (#fleetGrid)
  const fleetSlider = $('#fleetSlider');
  const fleetGrid = $('#fleetGrid');

  function renderFleet(filter = 'all') {
    const list = filter === 'all' ? FLEET : FLEET.filter((c) => c.type === filter);
    if (fleetSlider) {
      fleetSlider.innerHTML = list.map((c) => `<div class="rc-slide">${carCard(c)}</div>`).join('');
      fleetSlider.scrollTo({ left: 0 });
    }
    if (fleetGrid) {
      fleetGrid.innerHTML = list.map((c) => `<div class="col-sm-6 col-lg-4">${carCard(c)}</div>`).join('');
    }
    $$('#fleetFilter .btn').forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
  }

  if (fleetSlider || fleetGrid) {
    const startType = params.get('type');
    renderFleet(['hatchback', 'sedan', 'suv'].includes(startType) ? startType : 'all');
    $$('#fleetFilter .btn').forEach((b) => b.addEventListener('click', () => renderFleet(b.dataset.filter)));
    $$('[data-filter-link]').forEach((a) => a.addEventListener('click', () => renderFleet(a.dataset.filterLink)));

    [fleetSlider, fleetGrid].forEach((box) => box?.addEventListener('click', (e) => {
      const fav = e.target.closest('.car-fav');
      if (fav) {
        fav.classList.toggle('active');
        fav.querySelector('i').className = fav.classList.contains('active') ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        return;
      }
      const book = e.target.closest('[data-book-car]');
      if (book && bookingForm) {
        selectedCar = book.dataset.bookCar;
        showToast(`${selectedCar} selected. Fill in your trip details.`);
        setTimeout(() => $('#bkFrom')?.focus({ preventScroll: true }), 700);
      }
    }));
  }

  /* ---------- Generic sliders (fleet + testimonials) ---------- */
  function slide(slider, dir) {
    const first = slider.querySelector('.rc-slide');
    if (!first) return;
    const step = first.getBoundingClientRect().width + 24;
    const max = slider.scrollWidth - slider.clientWidth - 5;
    if (dir > 0 && slider.scrollLeft >= max) slider.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && slider.scrollLeft <= 5) slider.scrollTo({ left: slider.scrollWidth, behavior: 'smooth' });
    else slider.scrollBy({ left: step * dir, behavior: 'smooth' });
  }
  $$('[data-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slider = $(btn.dataset.target);
      if (slider) slide(slider, btn.dataset.slide === 'next' ? 1 : -1);
    });
  });

  const testi = $('#testiSlider');
  if (testi) {
    let paused = false;
    ['mouseenter', 'touchstart'].forEach((ev) => testi.addEventListener(ev, () => (paused = true), { passive: true }));
    testi.addEventListener('mouseleave', () => (paused = false));
    setInterval(() => { if (!paused && !document.hidden) slide(testi, 1); }, 5000);
  }

  /* ---------- Shared form helpers ---------- */
  const tripNames = { local: 'Local (Hourly)', intercity: 'Intercity / Outstation', airport: 'Airport / Station Transfer', oneway: 'One-Way Drop' };

  function digitsOnly(input) {
    input?.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 10); });
  }
  function niceDate(v) {
    return v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  }

  /* ---------- Home booking form ---------- */
  if (bookingForm) {
    const tripInput = $('#bkTrip');
    const dropCol = $('#dropCol');
    const pkgCol = $('#pkgCol');
    const bkTo = $('#bkTo');
    const dateInput = $('#bkDate');

    const tabs = $('.trip-tabs');
    const indicator = $('.trip-indicator');
    const swapBtn = $('#bkSwap');

    // Slide the red pill under the active trip tab
    const moveIndicator = (scroll) => {
      const act = $('.trip-tab.active');
      if (!indicator || !act) return;
      tabs.classList.add('has-indicator');
      indicator.style.setProperty('--ind-x', act.offsetLeft + 'px');
      indicator.style.setProperty('--ind-w', act.offsetWidth + 'px');
      if (scroll) tabs.scrollTo({ left: act.offsetLeft - 24, behavior: 'smooth' });
    };

    const setTrip = (trip, scroll) => {
      if (!tripNames[trip]) return;
      tripInput.value = trip;
      $$('.trip-tab').forEach((t) => {
        const on = t.dataset.trip === trip;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on);
      });
      const isLocal = trip === 'local';
      dropCol.classList.toggle('d-none', isLocal);
      pkgCol.classList.toggle('d-none', !isLocal);
      bkTo.required = !isLocal;
      bkTo.placeholder = trip === 'airport' ? 'e.g. Kolkata Airport (CCU)' : 'e.g. Digha';
      swapBtn?.classList.toggle('d-none', isLocal);
      $('#bkFrom').classList.toggle('has-action', !isLocal);
      moveIndicator(scroll);
    };

    window.addEventListener('resize', () => moveIndicator(false));
    document.fonts?.ready.then(() => moveIndicator(false));

    // Swap pickup <-> drop
    swapBtn?.addEventListener('click', () => {
      const from = $('#bkFrom');
      [from.value, bkTo.value] = [bkTo.value, from.value];
    });

    $$('.trip-tab').forEach((t) => t.addEventListener('click', () => setTrip(t.dataset.trip, true)));
    $$('[data-trip-link]').forEach((a) => a.addEventListener('click', () => setTrip(a.dataset.tripLink)));

    const fillRoute = (from, to, trip = 'intercity', notify = true) => {
      setTrip(trip);
      $('#bkFrom').value = from || '';
      if (trip !== 'local') bkTo.value = to || '';
      $('#booking').scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (notify) showToast(to ? `Route selected: ${from || 'Kolkata'} → ${to}` : 'Local package selected');
    };

    $$('[data-route]').forEach((tile) => {
      tile.addEventListener('click', (e) => {
        e.preventDefault();
        const trip = tile.dataset.trip || 'intercity';
        if (trip === 'airport') fillRoute('', tile.dataset.route, 'airport');
        else if (trip === 'local') fillRoute('Kolkata', '', 'local');
        else fillRoute(tile.dataset.from || 'Kolkata', tile.dataset.route);
      });
    });
    $$('.route-chip').forEach((chip) => {
      chip.setAttribute('role', 'button');
      chip.tabIndex = 0;
      const go = () => {
        const [from, to] = chip.textContent.split('→').map((s) => s.trim());
        fillRoute(from, to);
      };
      chip.addEventListener('click', go);
      chip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    // Pre-fill from links on other pages: /?trip=intercity&from=Kolkata&to=Digha&car=...#booking
    setTrip(tripNames[params.get('trip')] ? params.get('trip') : 'local');
    if (params.get('from') || params.get('to')) {
      setTimeout(() => fillRoute(params.get('from'), params.get('to'), tripInput.value, false), 400);
    }
    if (selectedCar) setTimeout(() => showToast(`${selectedCar} selected. Fill in your trip details.`), 800);

    digitsOnly($('#bkPhone'));

    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      bookingForm.classList.add('was-validated');
      if (!bookingForm.checkValidity()) {
        showToast('Please fill all required fields correctly.');
        return;
      }
      const trip = tripInput.value;
      const text = [
        'Hello RentCab.online, I want to book a cab.',
        `Trip: ${tripNames[trip]}`,
        `Pickup: ${val('#bkFrom')}`,
        trip === 'local' ? `Package: ${$('#bkPackage').selectedOptions[0].text}` : `Drop: ${val('#bkTo')}`,
        `Date & Time: ${niceDate(dateInput.dataset.iso)}`,
        selectedCar ? `Cab: ${selectedCar}` : '',
        `Mobile: ${val('#bkPhone')}`,
        offerLine()
      ].filter(Boolean).join('\n');

      saveBooking({
        source: 'home',
        trip_type: tripNames[trip],
        pickup: val('#bkFrom'),
        drop_to: trip === 'local' ? '' : val('#bkTo'),
        package: trip === 'local' ? $('#bkPackage').selectedOptions[0].text : '',
        pickup_at: dateInput.dataset.iso,
        phone: `+91${val('#bkPhone')}`,
        cab: selectedCar || ''
      });

      const via = e.submitter?.dataset.send || 'whatsapp';
      if (via === 'email') {
        sendEmail(`Cab Booking Enquiry – ${tripNames[trip]}`, text);
        showToast('Opening your email app…');
      } else {
        sendWhatsApp(text);
        showToast('Thank you! Opening WhatsApp to confirm your fare…');
      }
      bookingForm.reset();
      bookingForm.classList.remove('was-validated');
      setTrip(trip);
    });
  }

  /* ---------- Contact page enquiry form ---------- */
  const enquiryForm = $('#enquiryForm');
  if (enquiryForm) {
    digitsOnly($('#enqPhone'));
    if (tripNames[params.get('trip')]) {
      $('#enqTrip').value = params.get('trip');
      $('#enqTrip').dispatchEvent(new Event('change')); // refresh the custom dropdown
    }

    enquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      enquiryForm.classList.add('was-validated');
      if (!enquiryForm.checkValidity()) {
        showToast('Please fill all required fields correctly.');
        return;
      }
      const trip = $('#enqTrip');
      const text = [
        'New enquiry from RentCab.online',
        `Name: ${val('#enqName')}`,
        `Mobile: ${val('#enqPhone')}`,
        val('#enqEmail') ? `Email: ${val('#enqEmail')}` : '',
        `Trip: ${trip.selectedOptions[0].text}`,
        val('#enqFrom') ? `Pickup: ${val('#enqFrom')}` : '',
        val('#enqTo') ? `Drop: ${val('#enqTo')}` : '',
        $('#enqDate').dataset.iso ? `Date & Time: ${niceDate($('#enqDate').dataset.iso)}` : '',
        `Passengers: ${val('#enqPax')}`,
        `Cab: ${val('#enqCab')}`,
        offerLine(),
        val('#enqMsg') ? `Message: ${val('#enqMsg')}` : ''
      ].filter(Boolean).join('\n');

      saveBooking({
        source: 'contact',
        name: val('#enqName'),
        phone: `+91${val('#enqPhone')}`,
        email: val('#enqEmail'),
        trip_type: trip.selectedOptions[0].text,
        pickup: val('#enqFrom'),
        drop_to: val('#enqTo'),
        pickup_at: $('#enqDate').dataset.iso,
        passengers: val('#enqPax'),
        cab: val('#enqCab'),
        message: val('#enqMsg')
      });

      const via = e.submitter?.dataset.send || 'whatsapp';
      if (via === 'email') {
        sendEmail(`Enquiry from ${val('#enqName')} – ${trip.selectedOptions[0].text}`, text);
        showToast('Opening your email app with the enquiry…');
      } else {
        sendWhatsApp(text);
        showToast('Thank you! Opening WhatsApp to send your enquiry…');
      }
      enquiryForm.reset();
      enquiryForm.classList.remove('was-validated');
    });
  }

  /* ---------- Newsletter (footer) → sends the subscription to the enquiry email ---------- */
  $('#newsletterForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#nlEmail');
    if (!input.checkValidity() || !input.value) {
      input.classList.add('is-invalid');
      showToast('Please enter a valid email address.');
      return;
    }
    input.classList.remove('is-invalid');
    sendEmail('Newsletter subscription – RentCab.online', `Please add me to the RentCab.online offers list.\nEmail: ${input.value}`);
    input.value = '';
    showToast('Thanks for subscribing!');
  });

  /* ---------- Blog search (blog page) ---------- */
  const blogSearch = $('#blogSearch');
  if (blogSearch) {
    const items = $$('[data-post]');
    const empty = $('#noPosts');
    const run = (q) => {
      q = q.toLowerCase().trim();
      let shown = 0;
      items.forEach((it) => {
        const hit = !q || it.textContent.toLowerCase().includes(q);
        it.classList.toggle('d-none', !hit);
        if (hit) shown++;
      });
      empty?.classList.toggle('d-none', shown > 0);
    };
    blogSearch.addEventListener('input', () => run(blogSearch.value));
    $$('[data-blog-cat]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      blogSearch.value = a.dataset.blogCat;
      run(a.dataset.blogCat);
    }));
  }

  /* ---------- Video modal (load iframe only when opened) ---------- */
  const videoModal = $('#videoModal');
  const frame = $('#videoFrame');
  videoModal?.addEventListener('show.bs.modal', () => { frame.src = frame.dataset.src; });
  videoModal?.addEventListener('hidden.bs.modal', () => { frame.src = ''; });

  /* ---------- Scroll reveal + counters ---------- */
  function animateCount(el) {
    const target = +el.dataset.count;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / 1600, 1);
      el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3))).toLocaleString('en-IN');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in-view');
        $$('[data-count]', en.target).forEach((c) => { if (!c.dataset.done) { c.dataset.done = 1; animateCount(c); } });
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    $$('.reveal').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('in-view'));
    $$('[data-count]').forEach((c) => (c.textContent = c.dataset.count));
  }


  /* ---------- Christmas offer popup (all pages) ----------
     Change the offer here. It shows only between start and end,
     and stays hidden for 24 hours after the visitor closes it.        */
  const XMAS = {
    off: '25%',
    start: new Date('2026-12-01T00:00:00'),
    end: OFFER_END,
    delay: 4000,        // ms after page load
    hideHours: 24
  };

  (function xmasPopup() {
    const now = new Date();
    if (now < XMAS.start || now > XMAS.end) return;
    if (Date.now() - (+localStorage.getItem('rc-xmas-closed') || 0) < XMAS.hideHours * 3600000) return;

    const validTill = XMAS.end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const box = document.createElement('aside');
    box.className = 'xmas-pop';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Christmas offer');
    box.innerHTML = `
      <div class="xmas-snow" aria-hidden="true"></div>
      <i class="fa-solid fa-gifts xmas-deco" aria-hidden="true"></i>
      <button type="button" class="xmas-close" aria-label="Close offer"><i class="fa-solid fa-xmark"></i></button>
      <span class="xmas-badge"><span class="xmas-dot"></span> Christmas Offer</span>
      <h4 class="xmas-title">Get <span>RentCab</span> rides at up to ${XMAS.off} off</h4>
      <p class="xmas-text">Celebrate Christmas &amp; New Year with family trips across Bengal: Digha, Darjeeling &amp; more.</p>
      <a href="tel:+${WHATSAPP_NUMBER}" class="xmas-code">
        <span><i class="fa-solid fa-phone-volume me-2"></i>Urgent booking? Call <strong>${PHONE_DISPLAY}</strong></span>
        <i class="fa-solid fa-arrow-right"></i>
      </a>
      <a href="index.html?offer=christmas#booking" class="xmas-btn">Book Now <i class="fa-solid fa-arrow-right"></i></a>
      <small class="xmas-valid"><i class="fa-regular fa-clock me-1"></i>Valid till ${validTill}</small>`;

    const close = (remember = true) => {
      if (remember) localStorage.setItem('rc-xmas-closed', Date.now());
      box.classList.remove('show');
      document.body.classList.remove('xmas-open');
      setTimeout(() => box.remove(), 500);
    };

    box.querySelector('.xmas-close').addEventListener('click', () => close());
    box.querySelector('.xmas-code').addEventListener('click', () => sessionStorage.setItem('rc-offer', OFFER_LABEL));
    box.querySelector('.xmas-btn').addEventListener('click', (e) => {
      sessionStorage.setItem('rc-offer', OFFER_LABEL);
      if (bookingForm) {                       // already on the home page
        e.preventDefault();
        $('#booking').scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast('Christmas offer applied to your booking 🎄');
      }
      close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.isConnected && box.contains(document.activeElement)) close(); });

    setTimeout(() => {
      document.body.appendChild(box);
      document.body.classList.add('xmas-open');
      requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('show')));
    }, XMAS.delay);
  })();

  /* ---------- Home blog slider (arrows + dots) ---------- */
  $$('.bs-slider').forEach((box) => {
    const track = $('.bs-track', box);
    const dots = $('.bs-dots', box);
    const navs = $$('.bs-nav', box.closest('section') || document);
    if (!track) return;
    const step = () => {
      const card = $('.bs-card', track);
      return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const pages = Math.max(1, Math.ceil(track.scrollWidth / track.clientWidth - 0.05));
      if (dots && dots.children.length !== pages) dots.innerHTML = '<span class="bs-dot"></span>'.repeat(pages);
      const at = max <= 0 ? 0 : Math.round((track.scrollLeft / max) * (pages - 1));
      Array.from(dots?.children || []).forEach((d, i) => d.classList.toggle('active', i === at));
      navs.forEach((b) => { b.disabled = +b.dataset.dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= max - 2; });
    };
    navs.forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: step() * +b.dataset.dir, behavior: 'smooth' })));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Legal pages: highlight current section in "On this page" ---------- */
  const tocLinks = $$('#legalToc a');
  if (tocLinks.length) {
    const heads = tocLinks.map((a) => document.querySelector(a.getAttribute('href')));
    let ticking = false;
    const spy = () => {
      ticking = false;
      let idx = 0;
      heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top <= 140) idx = i; });
      tocLinks.forEach((a, i) => {
        a.classList.toggle('active', i === idx);
        if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }
  /* Mobile section list: close it once a section is picked */
  $$('.legal-toc-mobile a').forEach((a) => a.addEventListener('click', () => { a.closest('details').open = false; }));

  /* ---------- Contact page: switch map between Kolkata and Burdwan ---------- */
  const locMap = $('#locationMap');
  if (locMap) {
    $$('.map-tab').forEach((btn) => btn.addEventListener('click', () => {
      $$('.map-tab').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      locMap.src = `https://www.google.com/maps?q=${btn.dataset.map}&output=embed`;
      locMap.title = btn.dataset.mapTitle;
    }));
  }

  /* ---------- Footer year ---------- */
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
