
    // ---- mobile menu ----
    const burgerBtn = document.getElementById('burgerBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    burgerBtn.addEventListener('click', () => {
      burgerBtn.classList.toggle('open');
      mobileMenu.classList.toggle('open');
    });
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        burgerBtn.classList.remove('open');
        mobileMenu.classList.remove('open');
      });
    });

    // ---- Desktop & Mobile Dropdown Menus ----
    document.querySelectorAll('.nav-dropdown').forEach(dd => {
      const btn = dd.querySelector('.nav-drop-btn');
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dd.classList.contains('open');
        document.querySelectorAll('.nav-dropdown.open').forEach(o => {
          o.classList.remove('open');
          o.querySelector('.nav-drop-btn')?.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          dd.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
      dd.querySelectorAll('.nav-drop-menu a').forEach(link => {
        link.addEventListener('click', () => {
          dd.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        });
      });
    });
    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-dropdown.open').forEach(o => {
        o.classList.remove('open');
        o.querySelector('.nav-drop-btn')?.setAttribute('aria-expanded', 'false');
      });
    });
    document.querySelectorAll('.mm-group').forEach(grp => {
      const btn = grp.querySelector('.mm-group-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const next = !grp.classList.contains('open');
        grp.classList.toggle('open', next);
        btn.setAttribute('aria-expanded', String(next));
      });
    });

    // ---- gallery / lightbox ----
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    document.querySelectorAll('.g-item').forEach(item => {
      item.addEventListener('click', () => {
        const img = item.querySelector('img');
        lightboxImg.src = img.src;
        lightbox.classList.add('open');
      });
    });
    function closeLightbox() { lightbox.classList.remove('open'); lightboxImg.src = ''; }
    document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

    // ---- language toggle ----
    const body = document.body;
    const html = document.documentElement;
    const toggle = document.getElementById('langToggle');
    toggle.addEventListener('click', () => {
      const isAr = body.classList.contains('lang-ar');
      if (isAr) {
        body.classList.remove('lang-ar'); body.classList.add('lang-en');
        html.setAttribute('lang', 'en'); html.setAttribute('dir', 'ltr');
        toggle.querySelector('[data-lang="en"]').classList.add('active');
        toggle.querySelector('[data-lang="ar"]').classList.remove('active');
      } else {
        body.classList.remove('lang-en'); body.classList.add('lang-ar');
        html.setAttribute('lang', 'ar'); html.setAttribute('dir', 'rtl');
        toggle.querySelector('[data-lang="ar"]').classList.add('active');
        toggle.querySelector('[data-lang="en"]').classList.remove('active');
      }
      if (typeof renderTrainingAndTestimonials === 'function') {
        renderTrainingAndTestimonials();
      }
    });

    // ---- theme toggle (light / normal / dark) ----
    const themeSwitcher = document.getElementById('themeModeSwitcher');
    function getCmsBrandLogos() {
      try {
        const raw = localStorage.getItem('preventech_cms_data');
        if (!raw) return { dark: 'logo.png', light: 'logo.png' };
        const data = JSON.parse(raw);
        const hero = data?.hero || {};
        const darkLogo = hero.img_dark || hero.img || 'logo.png';
        const lightLogo = hero.img_light || darkLogo || 'logo.png';
        return { dark: darkLogo, light: lightLogo };
      } catch (e) {
        return { dark: 'logo.png', light: 'logo.png' };
      }
    }
    function applyThemeBrandLogos(mode) {
      const currentMode = mode || html.getAttribute('data-theme') || 'dark';
      const { dark, light } = getCmsBrandLogos();
      const headerLogo = currentMode === 'dark' ? dark : light;
      document.querySelectorAll('.brand img').forEach(img => {
        if (img.getAttribute('src') !== headerLogo) img.src = headerLogo;
      });
      // Footer always uses a dark (--deep) background
      document.querySelectorAll('.footer-brand img').forEach(img => {
        if (img.getAttribute('src') !== dark) img.src = dark;
      });
    }
    function applyTheme(mode) {
      const validMode = ['light', 'normal', 'dark'].includes(mode) ? mode : 'dark';
      html.setAttribute('data-theme', validMode);
      try { localStorage.setItem('preventech-theme', validMode); } catch (e) { }
      if (themeSwitcher) {
        themeSwitcher.querySelectorAll('.theme-opt').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-theme-val') === validMode);
        });
      }
      applyThemeBrandLogos(validMode);
    }
    let savedTheme = null;
    try { savedTheme = localStorage.getItem('preventech-theme'); } catch (e) { }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));
    if (themeSwitcher) {
      themeSwitcher.querySelectorAll('.theme-opt').forEach(btn => {
        btn.addEventListener('click', () => applyTheme(btn.getAttribute('data-theme-val')));
      });
    }

    function makeLocalRecordId(prefix) {
      const uid = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID().slice(0, 8).toUpperCase()
        : Math.floor(100000 + Math.random() * 900000).toString(36).toUpperCase();
      return `${prefix}-${uid}`;
    }

    function submitWebsiteRecord(type, record) {
      const isLocalPreview =
        /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname) ||
        window.location.protocol === 'file:';

      if (window.PrevenTechCloud && typeof window.PrevenTechCloud.enqueueSubmission === 'function') {
        window.PrevenTechCloud.enqueueSubmission(type, record);
      }

      if (isLocalPreview) {
        const key = type === 'booking' ? 'preventech_bookings' : 'preventech_leads';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.unshift(record);
        localStorage.setItem(key, JSON.stringify(existing));
        window.dispatchEvent(new Event('storage'));
      }
    }

    // ---- Calendly Consultation Modal ----
    let currentCalendlyUrl = 'https://calendly.com/';
    const calendlyModal = document.getElementById('calendlyModal');
    const calendlyIframe = document.getElementById('calendlyIframe');
    const calendlyExtLink = document.getElementById('calendlyExternalLink');
    const openCalendlyBtn = document.getElementById('openCalendlyModalBtn');
    const closeCalendlyBtn = document.getElementById('closeCalendlyModalBtn');

    function closeCalendlyModal() {
      if (!calendlyModal) return;
      calendlyModal.classList.remove('open');
      calendlyModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (calendlyIframe) calendlyIframe.src = 'about:blank';
    }

    if (openCalendlyBtn && calendlyModal) {
      openCalendlyBtn.addEventListener('click', () => {
        const base = (currentCalendlyUrl || 'https://calendly.com/').trim();
        let hasEventPath = false;
        try {
          const parsed = new URL(base);
          hasEventPath = parsed.pathname.replace(/\//g, '').length > 0;
        } catch {}

        if (!hasEventPath) {
          window.open(base, '_blank', 'noopener');
          return;
        }

        const sep = base.includes('?') ? '&' : '?';
        const embedUrl = `${base}${sep}embed_domain=${encodeURIComponent(window.location.hostname || 'preventech.solutions')}&embed_type=Inline`;
        if (calendlyIframe) calendlyIframe.src = embedUrl;
        if (calendlyExtLink) calendlyExtLink.href = base;
        calendlyModal.classList.add('open');
        calendlyModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    }
    if (closeCalendlyBtn) closeCalendlyBtn.addEventListener('click', closeCalendlyModal);
    if (calendlyModal) {
      calendlyModal.addEventListener('click', (e) => {
        if (e.target === calendlyModal) closeCalendlyModal();
      });
    }

    // ---- booking: calendar (legacy fallback if present) ----
    const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const DAYS_AR = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const calGrid = document.getElementById('calGrid');
    const calDayNames = document.getElementById('calDayNames');
    const calMonthLabel = document.getElementById('calMonthLabel');
    if (calGrid && calDayNames) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();
    let selectedDate = null; // {y,m,d}
    const calPrev = document.getElementById('calPrev');
    const calNext = document.getElementById('calNext');

    calDayNames.innerHTML = DAYS_AR.map((d, i) => `<span><span class="t-ar">${d}</span><span class="t-en">${DAYS_EN[i]}</span></span>`).join('');

    function getBookingAvailability() {
      try {
        const raw = localStorage.getItem('preventech_booking_availability');
        if (raw) return JSON.parse(raw);
      } catch (e) { }
      return {
        days: [0, 1, 2, 3, 4], // Sun-Thu
        slots: [
          { ar: "09:00 صباحًا", en: "09:00 AM" },
          { ar: "10:00 صباحًا", en: "10:00 AM" },
          { ar: "11:30 صباحًا", en: "11:30 AM" },
          { ar: "01:00 ظهرًا", en: "01:00 PM" },
          { ar: "02:30 ظهرًا", en: "02:30 PM" },
          { ar: "04:00 عصرًا", en: "04:00 PM" }
        ]
      };
    }

    function isAvailableDay(y, m, d) {
      const dt = new Date(y, m, d);
      if (dt < today) return false;
      const dow = dt.getDay(); // 0=Sun, 1=Mon... 6=Sat
      const avail = getBookingAvailability();
      return avail.days.includes(dow);
    }

    function renderCalendar() {
      calMonthLabel.innerHTML = `<span class="t-ar">${MONTHS_AR[viewMonth]} ${viewYear}</span><span class="t-en">${MONTHS_EN[viewMonth]} ${viewYear}</span>`;
      const firstDow = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      let html = '';
      for (let i = 0; i < firstDow; i++) { html += `<span class="day-cell pad"></span>`; }
      for (let d = 1; d <= daysInMonth; d++) {
        const avail = isAvailableDay(viewYear, viewMonth, d);
        const disabled = !avail;
        const isSelected = selectedDate && selectedDate.y === viewYear && selectedDate.m === viewMonth && selectedDate.d === d;
        html += `<span class="day-cell ${disabled ? 'disabled' : 'avail'} ${isSelected ? 'selected' : ''}" data-d="${d}">${d}</span>`;
      }
      calGrid.innerHTML = html;

      const isCurrentMonth = (viewYear === today.getFullYear() && viewMonth === today.getMonth());
      calPrev.disabled = isCurrentMonth;

      calGrid.querySelectorAll('.day-cell.avail').forEach(cell => {
        cell.addEventListener('click', () => {
          selectedDate = { y: viewYear, m: viewMonth, d: parseInt(cell.dataset.d, 10) };
          renderCalendar();
          updateSummary();
        });
      });
    }

    calPrev.addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderCalendar();
    });
    calNext.addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderCalendar();
    });

    renderCalendar();

    // ---- booking: time slots ----
    let selectedTime = null;
    function renderTimeSlots() {
      const avail = getBookingAvailability();
      const times = avail.slots || [];
      const timeSlotsEl = document.getElementById('timeSlots');
      if (!timeSlotsEl) return;

      timeSlotsEl.innerHTML = times.map((t, i) => `
        <div class="time-chip" data-i="${i}"><span class="t-ar">${t.ar}</span><span class="t-en">${t.en}</span></div>
      `).join('');

      timeSlotsEl.querySelectorAll('.time-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          timeSlotsEl.querySelectorAll('.time-chip').forEach(c => c.classList.remove('selected'));
          chip.classList.add('selected');
          selectedTime = times[parseInt(chip.dataset.i, 10)];
          updateSummary();
        });
      });
    }

    renderTimeSlots();
    window.addEventListener('storage', () => {
      renderCalendar();
      renderTimeSlots();
    });

    // ---- Collapsible Date Trigger Script ----
    const dateTriggerBtn = document.getElementById('dateTriggerBtn');
    const calendarPickerWrap = document.getElementById('calendarPickerWrap');
    if (dateTriggerBtn && calendarPickerWrap) {
      dateTriggerBtn.addEventListener('click', () => {
        calendarPickerWrap.classList.toggle('open');
        dateTriggerBtn.classList.toggle('active');
      });
    }

    function updateSummary() {
      const summary = document.getElementById('selectedSummary');
      const triggerAr = document.getElementById('dateTriggerTextAr');
      const triggerEn = document.getElementById('dateTriggerTextEn');

      if (!selectedDate && !selectedTime) {
        if (summary) summary.textContent = '';
        return;
      }

      const dateStrAr = selectedDate ? `${selectedDate.d} ${MONTHS_AR[selectedDate.m]} ${selectedDate.y}` : '';
      const dateStrEn = selectedDate ? `${MONTHS_EN[selectedDate.m]} ${selectedDate.d}, ${selectedDate.y}` : '';
      const isAr = document.body.classList.contains('lang-ar');

      const fullStrAr = `📅 ${dateStrAr}${selectedTime ? ' • ' + selectedTime.ar : ''}`;
      const fullStrEn = `📅 ${dateStrEn}${selectedTime ? ' • ' + selectedTime.en : ''}`;

      if (summary) summary.textContent = isAr ? fullStrAr : fullStrEn;
      if (triggerAr && dateStrAr) triggerAr.textContent = fullStrAr;
      if (triggerEn && dateStrEn) triggerEn.textContent = fullStrEn;
    }
    toggle.addEventListener('click', updateSummary);

    // ---- booking: submit ----
    const bkSubmitBtn = document.getElementById('bkSubmit');
    let lastBookingSubmitAt = 0;
    bkSubmitBtn.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastBookingSubmitAt < 2500) return;

      const name = document.getElementById('bkName').value.trim();
      const email = document.getElementById('bkEmail').value.trim();
      const phone = document.getElementById('bkPhone').value.trim();
      const org = document.getElementById('bkOrg') ? document.getElementById('bkOrg').value.trim() : '';
      const solutionAr = document.getElementById('bkSolutionAr') ? document.getElementById('bkSolutionAr').value : 'Mo\'eenTech';
      const notes = document.getElementById('bkNotes') ? document.getElementById('bkNotes').value.trim() : '';
      const isAr = document.body.classList.contains('lang-ar');

      if (!name || !email || !phone || !selectedDate || !selectedTime) {
        alert(isAr ? 'الرجاء تعبئة الاسم والبريد ورقم الجوال، واختيار التاريخ والوقت.' : 'Please fill in your name, email, phone, and select a date and time.');
        return;
      }

      lastBookingSubmitAt = now;

      // Save booking and queue cloud sync without polluting live dashboard cache
      try {
        const dateStr = `${selectedDate.d} ${MONTHS_AR[selectedDate.m]} ${selectedDate.y}`;
        const timeStr = selectedTime ? selectedTime.ar : '';
        const titleStr = document.getElementById('bkTitle') ? document.getElementById('bkTitle').value.trim() : '';
        const inquiryStr = document.getElementById('bkInquiryAr') ? document.getElementById('bkInquiryAr').value : 'استفسار عام';
        const uid = makeLocalRecordId('UID').slice(4);

        const newBooking = {
          id: 'BK-' + uid,
          name: name,
          email: email,
          phone: phone,
          org: org || 'منشأة صحية',
          solution: solutionAr,
          date: dateStr,
          time: timeStr,
          notes: notes,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'مؤكدة'
        };
        submitWebsiteRecord('booking', newBooking);

        // Save as Contact Lead/Inquiry
        const newLead = {
          id: 'LD-' + uid,
          name: name,
          title: titleStr || 'ممثل منشأة',
          org: org || 'منشأة صحية',
          email: email,
          phone: phone,
          inquiry: inquiryStr,
          solution: solutionAr,
          message: notes || 'طلب تواصل واستشارة عبر الموقع',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          date: dateStr
        };
        submitWebsiteRecord('lead', newLead);
      } catch (e) {
        console.error('Booking & Contact sync error:', e);
      }

      showSiteToast(
        isAr ? 'تم تأكيد حجز الموعد بنجاح! 📅' : 'Appointment Booked Successfully! 📅',
        isAr ? 'تم إرسال حجزك إلى لوحة التحكم، وسيتم التواصل معك بالموعد المحدد.' : 'Your booking has been synced to the dashboard and team calendar!',
        'success'
      );

      document.getElementById('bookingFormView').style.display = 'none';
      document.getElementById('bookingConfirm').classList.add('show');
    });
    document.getElementById('bkNewBooking').addEventListener('click', () => {
      document.getElementById('bookingForm').reset();
      selectedDate = null; selectedTime = null;
      timeSlotsEl.querySelectorAll('.time-chip').forEach(c => c.classList.remove('selected'));
      renderCalendar(); updateSummary();
      document.getElementById('bookingConfirm').classList.remove('show');
      document.getElementById('bookingFormView').style.display = 'block';
    });
    } // end legacy calendar block

    // ---- Site Toast Notification Engine ----
    function showSiteToast(title, message, type = 'success') {
      let container = document.getElementById('siteToastContainer');
      if (!container) {
        container = document.createElement('div');
        container.id = 'siteToastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
      }

      const toast = document.createElement('div');
      toast.className = `site-toast toast-${type}`;
      const icon = type === 'success' ? '🚀' : (type === 'danger' ? '⚠️' : 'ℹ️');

      toast.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-msg">${message}</div>
      </div>
    `;

      container.appendChild(toast);

      setTimeout(() => {
        toast.style.animation = 'toastFadeOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
      }, 4500);
    }

    // ---- Contact Us Section Form Handler ----
    const contactSectionForm = document.getElementById('contactSectionForm');
    if (contactSectionForm) {
      let lastContactSubmitAt = 0;
      contactSectionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const now = Date.now();
        if (now - lastContactSubmitAt < 2500) return;

        const name = document.getElementById('ctName').value.trim();
        const email = document.getElementById('ctEmail').value.trim();
        const org = document.getElementById('ctOrg') ? document.getElementById('ctOrg').value.trim() : '';
        const message = document.getElementById('ctMessage').value.trim();
        const isAr = document.body.classList.contains('lang-ar');

        if (!name || !email || !message) {
          showSiteToast(
            isAr ? 'حقول مطلوبة ⚠️' : 'Required Fields ⚠️',
            isAr ? 'يرجى تعبئة جميع الحقول المطلوبة (الاسم، البريد، والرسالة).' : 'Please fill in all required fields.',
            'danger'
          );
          return;
        }

        lastContactSubmitAt = now;

        // Queue lead for cloud sync without polluting live dashboard cache
        try {
          const newLead = {
            id: makeLocalRecordId('LD'),
            name: name,
            title: 'تواصل مباشر عبر الموقع',
            org: org || 'جهة صحية',
            email: email,
            phone: '-',
            inquiry: 'تواصل عام',
            solution: 'حلول PrevenTech',
            message: message,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            date: 'اليوم'
          };
          submitWebsiteRecord('lead', newLead);
        } catch (err) {
          console.error('Contact lead save error:', err);
        }

        // Clear input fields
        contactSectionForm.reset();

        // Show Toast Notification
        showSiteToast(
          isAr ? 'تم إرسال رسالتك بنجاح! 🚀' : 'Message Sent Successfully! 🚀',
          isAr ? 'شكراً لتواصلك معنا، تم إرسال رسالتك فوراً إلى لوحة التحكم وسيتم الرد عليك قريباً.' : 'Thank you for reaching out! Your message was sent to our dashboard.',
          'success'
        );
      });
    }

    // ================= WEBSITE DYNAMIC CONTENT SYNC =================
    const defaultProjectLogos = {};
    document.querySelectorAll('#solutionsList .product-card').forEach(card => {
      const id = card.getAttribute('data-project-id');
      const img = card.querySelector('.product-logo-plate img');
      if (id && img) defaultProjectLogos[id] = img.src;
    });

    function escapeTextHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function updateExistingProjectCard(card, proj, fallbackImg) {
      if (!card || !proj) return;
      const imgEl = card.querySelector('.product-logo-plate img');
      if (imgEl) {
        imgEl.src = (proj.image && proj.image.length > 5) ? proj.image : (fallbackImg || 'logo.png');
        if (proj.brand) imgEl.alt = `${proj.brand} logo`;
      }
      const tagAr = card.querySelector('.product-tagline.t-ar');
      const tagEn = card.querySelector('.product-tagline.t-en');
      if (tagAr && proj.tagline_ar) tagAr.textContent = proj.tagline_ar;
      if (tagEn && proj.tagline_en) tagEn.textContent = proj.tagline_en;

      const h3Ar = card.querySelector('.product-body h3 .t-ar');
      const h3En = card.querySelector('.product-body h3 .t-en');
      if (h3Ar && proj.title_ar) h3Ar.textContent = proj.title_ar;
      if (h3En && proj.title_en) h3En.textContent = proj.title_en;

      const pAr = card.querySelector('.product-body p.t-ar');
      const pEn = card.querySelector('.product-body p.t-en');
      if (pAr && proj.desc_ar) pAr.textContent = proj.desc_ar;
      if (pEn && proj.desc_en) pEn.textContent = proj.desc_en;

      const ul = card.querySelector('.feature-list');
      if (ul && (Array.isArray(proj.features_ar) || Array.isArray(proj.features_en))) {
        const arList = Array.isArray(proj.features_ar) ? proj.features_ar : [];
        const enList = Array.isArray(proj.features_en) ? proj.features_en : [];
        const len = Math.max(arList.length, enList.length);
        if (len > 0) {
          let html = '';
          for (let i = 0; i < len; i++) {
            const arTxt = escapeTextHtml(arList[i] || enList[i] || '');
            const enTxt = escapeTextHtml(enList[i] || arList[i] || '');
            html += `<li><i></i><span class="t-ar">${arTxt}</span><span class="t-en">${enTxt}</span></li>`;
          }
          ul.innerHTML = html;
        }
      }
    }

    function applyCmsDataToLandingPage() {
      try {
        const raw = localStorage.getItem('preventech_cms_data');
        if (!raw) return;
        const data = JSON.parse(raw);

        // Section Visibilities
        if (data.visibility) {
          const secMap = {
            hero: document.getElementById('hero'),
            about: document.getElementById('about'),
            solutions: document.getElementById('solutions'),
            why: document.getElementById('why'),
            tech: document.querySelector('.tech-section'),
            process: document.querySelector('.process-section'),
            booking: document.querySelector('.booking-section'),
            contact: document.getElementById('contact')
          };
          for (let k in secMap) {
            if (secMap[k]) {
              secMap[k].style.display = (data.visibility[k] === false) ? 'none' : '';
            }
          }
        }

        // Hero Title & Description
        if (data.hero) {
          const heroH1Ar = document.querySelector('#hero h1 .t-ar');
          const heroH1En = document.querySelector('#hero h1 .t-en');
          const heroPAr = document.querySelector('#hero p .t-ar');
          const heroPEn = document.querySelector('#hero p .t-en');

          if (heroH1Ar && data.hero.title_ar) heroH1Ar.textContent = data.hero.title_ar;
          if (heroH1En && data.hero.title_en) heroH1En.textContent = data.hero.title_en;
          if (heroPAr && data.hero.desc_ar) heroPAr.textContent = data.hero.desc_ar;
          if (heroPEn && data.hero.desc_en) heroPEn.textContent = data.hero.desc_en;

          applyThemeBrandLogos();
        }

        // About Section Title & Description
        if (data.about) {
          const aboutH2Ar = document.querySelector('#about h2 .t-ar');
          const aboutH2En = document.querySelector('#about h2 .t-en');
          const aboutP1Ar = document.querySelector('#about .about-text p.t-ar');
          const aboutP1En = document.querySelector('#about .about-text p.t-en');

          if (aboutH2Ar && data.about.title_ar) aboutH2Ar.textContent = data.about.title_ar;
          if (aboutH2En && data.about.title_en) aboutH2En.textContent = data.about.title_en;
          if (aboutP1Ar && data.about.p1_ar) aboutP1Ar.textContent = data.about.p1_ar;
          if (aboutP1En && data.about.p1_en) aboutP1En.textContent = data.about.p1_en;
        }

        // Solutions & Projects (Built-in + Custom Added Projects)
        const solutionsList = document.getElementById('solutionsList');
        if (Array.isArray(data.projects) && data.projects.length > 0 && solutionsList) {
          solutionsList.querySelectorAll('.product-card[data-custom-project="true"]').forEach(el => el.remove());

          data.projects.forEach(proj => {
            const existingCard = solutionsList.querySelector(`.product-card[data-project-id="${proj.id}"]`);
            if (existingCard) {
              updateExistingProjectCard(existingCard, proj, defaultProjectLogos[proj.id]);
            } else {
              const card = document.createElement('div');
              card.className = 'product-card custom-project';
              card.setAttribute('data-project-id', proj.id || '');
              card.setAttribute('data-custom-project', 'true');

              const arList = Array.isArray(proj.features_ar) ? proj.features_ar : [];
              const enList = Array.isArray(proj.features_en) ? proj.features_en : [];
              const len = Math.max(arList.length, enList.length);
              let featHtml = '';
              for (let i = 0; i < len; i++) {
                featHtml += `<li><i></i><span class="t-ar">${escapeTextHtml(arList[i] || enList[i] || '')}</span><span class="t-en">${escapeTextHtml(enList[i] || arList[i] || '')}</span></li>`;
              }
              const imgSrc = (proj.image && proj.image.length > 5) ? proj.image : 'logo.png';
              const plateClass = (proj.image && proj.image.length > 5) ? 'product-logo-plate' : 'product-logo-plate plate-transparent';

              card.innerHTML = `
                <div class="product-media">
                  <div class="${plateClass}"><img src="${escapeTextHtml(imgSrc)}" alt="${escapeTextHtml(proj.brand || 'Project')} logo"></div>
                  ${proj.brand ? `<div style="font-size:1.15rem;font-weight:800;color:#fff;">${escapeTextHtml(proj.brand)}</div>` : ''}
                  <div class="product-tagline t-ar">${escapeTextHtml(proj.tagline_ar || '')}</div>
                  <div class="product-tagline t-en">${escapeTextHtml(proj.tagline_en || '')}</div>
                </div>
                <div class="product-body">
                  <h3><span class="t-ar">${escapeTextHtml(proj.title_ar || '')}</span><span class="t-en">${escapeTextHtml(proj.title_en || '')}</span></h3>
                  <p class="t-ar">${escapeTextHtml(proj.desc_ar || '')}</p>
                  <p class="t-en">${escapeTextHtml(proj.desc_en || '')}</p>
                  ${featHtml ? `<ul class="feature-list">${featHtml}</ul>` : ''}
                  <a href="#contact" class="btn btn-sm btn-product btn-custom-project">
                    <span class="t-ar">اعرف المزيد</span><span class="t-en">Learn More</span>
                  </a>
                </div>
              `;
              solutionsList.appendChild(card);
            }
          });

          // Sync custom projects into Booking Solution dropdowns
          ['bkSolutionAr', 'bkSolutionEn'].forEach(selId => {
            const sel = document.getElementById(selId);
            if (!sel) return;
            sel.querySelectorAll('option[data-custom-opt="true"]').forEach(o => o.remove());
            const anchor = sel.options[Math.min(2, sel.options.length - 1)] || null;
            data.projects.forEach(proj => {
              if (proj.id !== 'moeentech' && proj.id !== 'healora' && proj.brand) {
                const opt = document.createElement('option');
                opt.textContent = proj.brand;
                opt.value = proj.brand;
                opt.setAttribute('data-custom-opt', 'true');
                if (anchor) sel.insertBefore(opt, anchor);
                else sel.appendChild(opt);
              }
            });
          });
        } else if (data.solutions) {
          const prodH3Ar = document.querySelector('.product-card.moeentech h3 .t-ar');
          const prodH3En = document.querySelector('.product-card.moeentech h3 .t-en');
          const prodPAr = document.querySelector('.product-card.moeentech p.t-ar');
          const prodPEn = document.querySelector('.product-card.moeentech p.t-en');

          if (prodH3Ar && data.solutions.title_ar) prodH3Ar.textContent = data.solutions.title_ar;
          if (prodH3En && data.solutions.title_en) prodH3En.textContent = data.solutions.title_en;
          if (prodPAr && data.solutions.desc_ar) prodPAr.textContent = data.solutions.desc_ar;
          if (prodPEn && data.solutions.desc_en) prodPEn.textContent = data.solutions.desc_en;
        }

        // Tech Section Title
        if (data.tech) {
          const techTitleAr = document.querySelector('#tech .section-title .t-ar');
          const techTitleEn = document.querySelector('#tech .section-title .t-en');
          if (techTitleAr && data.tech.title_ar) techTitleAr.textContent = data.tech.title_ar;
          if (techTitleEn && data.tech.title_en) techTitleEn.textContent = data.tech.title_en;
        }

        // Process Section Title
        if (data.process) {
          const processTitleAr = document.querySelector('#process .section-title .t-ar');
          const processTitleEn = document.querySelector('#process .section-title .t-en');
          if (processTitleAr && data.process.title_ar) processTitleAr.textContent = data.process.title_ar;
          if (processTitleEn && data.process.title_en) processTitleEn.textContent = data.process.title_en;
        }

        // Consultation & Calendly Settings
        if (data.consultation) {
          const c = data.consultation;
          const setT = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
          setT('consultTitleAr', c.title_ar);
          setT('consultTitleEn', c.title_en);
          setT('consultDescAr', c.desc_ar);
          setT('consultDescEn', c.desc_en);
          setT('consultBtnAr', c.btn_ar);
          setT('consultBtnEn', c.btn_en);
          setT('consultEmailTag', c.email);
          if (c.calendly_url && c.calendly_url.trim()) {
            currentCalendlyUrl = c.calendly_url.trim();
          }
        }

        // Contact Info (Synced across Contact Section AND Footer — hides phone/email row & icon if empty!)
        if (data.contact) {
          const emailEl = document.getElementById('footerEmailDisplay');
          const phoneEl = document.getElementById('footerPhoneDisplay');
          const locEl = document.getElementById('footerLocDisplay');
          const contactEmailEl = document.getElementById('contactEmailDisplay');
          const contactPhoneEl = document.getElementById('contactPhoneDisplay');
          const contactLocAr = document.getElementById('contactLocAr');
          const contactLocEn = document.getElementById('contactLocEn');

          const emailVal = String(data.contact.email ?? '').trim();
          if (emailVal) {
            const safeEmail = escapeTextHtml(emailVal);
            if (emailEl) { emailEl.innerHTML = `✉ ${safeEmail}`; emailEl.style.display = ''; }
            if (contactEmailEl) { contactEmailEl.innerHTML = `<span class="ic">✉</span> ${safeEmail}`; contactEmailEl.style.display = ''; }
          } else {
            if (emailEl) emailEl.style.display = 'none';
            if (contactEmailEl) contactEmailEl.style.display = 'none';
          }

          const phoneVal = String(data.contact.phone ?? '').trim();
          if (phoneVal) {
            const safePhone = escapeTextHtml(phoneVal);
            if (phoneEl) { phoneEl.innerHTML = `☎ ${safePhone}`; phoneEl.style.display = ''; }
            if (contactPhoneEl) { contactPhoneEl.innerHTML = `<span class="ic">☎</span> ${safePhone}`; contactPhoneEl.style.display = ''; }
          } else {
            if (phoneEl) phoneEl.style.display = 'none';
            if (contactPhoneEl) contactPhoneEl.style.display = 'none';
          }

          const locVal = String(data.contact.location ?? '').trim();
          if (locVal) {
            const safeLoc = escapeTextHtml(locVal);
            if (locEl) { locEl.innerHTML = `📍 ${safeLoc}`; locEl.style.display = ''; }
            if (contactLocAr) { contactLocAr.textContent = locVal; contactLocAr.style.display = ''; }
            if (contactLocEn && locVal !== 'الرياض، المملكة العربية السعودية') {
              contactLocEn.textContent = locVal;
            }
          } else {
            if (locEl) locEl.style.display = 'none';
            if (contactLocAr) contactLocAr.style.display = 'none';
          }
        }

        // Social Links (Synced across Contact Section AND Footer)
        if (data.social) {
          if (data.social.twitter) {
            document.querySelectorAll('.social-row a[aria-label*="X"]').forEach(el => { el.href = data.social.twitter; });
          }
          if (data.social.instagram) {
            document.querySelectorAll('.social-row a[aria-label*="Instagram"]').forEach(el => { el.href = data.social.instagram; });
          }
          if (data.social.linkedin) {
            document.querySelectorAll('.social-row a[aria-label*="LinkedIn"]').forEach(el => { el.href = data.social.linkedin; });
          }
        }

        // Achievements Section
        if (data.achievements) {
          const achTitleAr = document.querySelector('#achievements .section-title .t-ar');
          const achTitleEn = document.querySelector('#achievements .section-title .t-en');
          const achSubAr = document.querySelector('#achievements .section-sub .t-ar');
          const achSubEn = document.querySelector('#achievements .section-sub .t-en');

          if (achTitleAr && data.achievements.title_ar) achTitleAr.textContent = data.achievements.title_ar;
          if (achTitleEn && data.achievements.title_en) achTitleEn.textContent = data.achievements.title_en;
          if (achSubAr && data.achievements.desc_ar) achSubAr.textContent = data.achievements.desc_ar;
          if (achSubEn && data.achievements.desc_en) achSubEn.textContent = data.achievements.desc_en;

          // Pills
          if (Array.isArray(data.achievements.pills)) {
            const pillEls = document.querySelectorAll('#achievements .achieve-pill');
            data.achievements.pills.forEach((p, i) => {
              if (pillEls[i]) {
                const iconEl = pillEls[i].querySelector('.achieve-icon');
                const tAr = pillEls[i].querySelector('b .t-ar');
                const tEn = pillEls[i].querySelector('b .t-en');
                const dAr = pillEls[i].querySelector('p .t-ar');
                const dEn = pillEls[i].querySelector('p .t-en');

                if (iconEl && p.icon) iconEl.textContent = p.icon;
                if (tAr && p.title_ar) tAr.textContent = p.title_ar;
                if (tEn && p.title_en) tEn.textContent = p.title_en;
                if (dAr && p.desc_ar) dAr.textContent = p.desc_ar;
                if (dEn && p.desc_en) dEn.textContent = p.desc_en;
              }
            });
          }

          // Gallery Images
          if (Array.isArray(data.achievements.gallery)) {
            const gItems = document.querySelectorAll('#galleryGrid .g-item img');
            data.achievements.gallery.forEach((src, i) => {
              if (gItems[i]) {
                if (!gItems[i].getAttribute('data-default-src')) {
                  gItems[i].setAttribute('data-default-src', gItems[i].src);
                }
                if (src && src.length > 5) {
                  gItems[i].src = src;
                } else if (gItems[i].getAttribute('data-default-src')) {
                  gItems[i].src = gItems[i].getAttribute('data-default-src');
                }
              }
            });
          }
        }
        // Training & Testimonials Visibility Controls (if toggled in CMS)
        if (data.visibility) {
          const trSec = document.getElementById('training');
          const rvSec = document.getElementById('testimonials');
          if (trSec && data.visibility.training !== undefined) {
            trSec.style.display = (data.visibility.training === false) ? 'none' : '';
          }
          if (rvSec && data.visibility.testimonials !== undefined) {
            rvSec.style.display = (data.visibility.testimonials === false) ? 'none' : '';
          }
        }

      } catch (e) { }
    }

    applyCmsDataToLandingPage();
    window.addEventListener('storage', applyCmsDataToLandingPage);

    // ================= TRAINING OPPORTUNITIES & TESTIMONIALS =================
    const DEFAULT_TRAINING_CONFIG = {
      max_pdf_mb: 5,
      section: {
        title_ar: 'فرص التدريب',
        title_en: 'Training Opportunities',
        desc_ar: 'انضم إلى برامج التدريب والتطوير المهني في PrevenTech واكتسب خبرة عملية في تطوير تقنيات الرعاية الصحية الذكية والذكاء الاصطناعي الطبي.',
        desc_en: 'Join PrevenTech’s professional training programs and gain hands-on experience building AI-driven Healthcare Technology & Digital Health innovations.',
        testimonials_title_ar: 'ماذا يقول متدربونا؟',
        testimonials_title_en: 'What Our Trainees Say',
        testimonials_sub_ar: 'تجارب حقيقية لمتدربينا في برامج التدريب والتطوير داخل PrevenTech',
        testimonials_sub_en: 'Authentic experiences shared by our trainees across PrevenTech programs'
      },
      types: [
        { id: 'TRTYPE-COOP', name_en: 'Cooperative Training', name_ar: 'التدريب التعاوني (COOP)', active: true },
        { id: 'TRTYPE-SUMMER', name_en: 'Summer Training', name_ar: 'التدريب الصيفي', active: true },
        { id: 'TRTYPE-GDP', name_en: 'Graduate Development Program (GDP)', name_ar: 'برنامج تطوير الخريجين (GDP)', active: true }
      ]
    };

    function getSiteTrainingConfig() {
      try {
        const raw = localStorage.getItem('preventech_training_config_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.types)) {
            return {
              max_pdf_mb: Math.max(1, Math.min(25, parseInt(parsed.max_pdf_mb, 10) || 5)),
              section: Object.assign({}, DEFAULT_TRAINING_CONFIG.section, parsed.section || {}),
              types: parsed.types
            };
          }
        }
      } catch (e) { }
      return DEFAULT_TRAINING_CONFIG;
    }

    function getPublicApprovedTestimonials() {
      try {
        const raw = localStorage.getItem('preventech_testimonials_public_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) { }
      return [];
    }

    function getTypeDisplayName(typeObj, isAr) {
      if (!typeObj) return '';
      if (isAr) {
        return typeObj.name_ar && typeObj.name_en && typeObj.name_ar !== typeObj.name_en
          ? `${typeObj.name_ar} — ${typeObj.name_en}`
          : (typeObj.name_ar || typeObj.name_en || '');
      }
      return typeObj.name_en || typeObj.name_ar || '';
    }

    function formatFileBytes(bytes) {
      if (!bytes || bytes <= 0) return '0 KB';
      if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }

    function renderTrainingAndTestimonials() {
      const isAr = document.body.classList.contains('lang-ar');
      const cfg = getSiteTrainingConfig();
      const activeTypes = (cfg.types || []).filter(t => t && t.active !== false);
      const sec = cfg.section || DEFAULT_TRAINING_CONFIG.section;

      const trTitleAr = document.getElementById('trainingTitleAr');
      const trTitleEn = document.getElementById('trainingTitleEn');
      const trDescAr = document.getElementById('trainingDescAr');
      const trDescEn = document.getElementById('trainingDescEn');
      const rvTitleAr = document.getElementById('testimonialsTitleAr');
      const rvTitleEn = document.getElementById('testimonialsTitleEn');
      const rvSubAr = document.getElementById('testimonialsSubAr');
      const rvSubEn = document.getElementById('testimonialsSubEn');

      if (trTitleAr && sec.title_ar) trTitleAr.textContent = sec.title_ar;
      if (trTitleEn && sec.title_en) trTitleEn.textContent = sec.title_en;
      if (trDescAr && sec.desc_ar) trDescAr.textContent = sec.desc_ar;
      if (trDescEn && sec.desc_en) trDescEn.textContent = sec.desc_en;
      if (rvTitleAr && sec.testimonials_title_ar) rvTitleAr.textContent = sec.testimonials_title_ar;
      if (rvTitleEn && sec.testimonials_title_en) rvTitleEn.textContent = sec.testimonials_title_en;
      if (rvSubAr && sec.testimonials_sub_ar) rvSubAr.textContent = sec.testimonials_sub_ar;
      if (rvSubEn && sec.testimonials_sub_en) rvSubEn.textContent = sec.testimonials_sub_en;

      const bannerCard = document.getElementById('trainingBannerCard');
      const bannerImg = document.getElementById('trainingBannerCustomImg');
      const bannerDefault = document.getElementById('trainingBannerDefaultContent');
      const bannerTitleAr = document.getElementById('trainingBannerTitleAr');
      const bannerTitleEn = document.getElementById('trainingBannerTitleEn');
      const bannerDescAr = document.getElementById('trainingBannerDescAr');
      const bannerDescEn = document.getElementById('trainingBannerDescEn');

      if (bannerTitleAr && sec.banner_title_ar) bannerTitleAr.textContent = sec.banner_title_ar;
      if (bannerTitleEn && sec.banner_title_en) bannerTitleEn.textContent = sec.banner_title_en;
      if (bannerDescAr && sec.banner_desc_ar) bannerDescAr.textContent = sec.banner_desc_ar;
      if (bannerDescEn && sec.banner_desc_en) bannerDescEn.textContent = sec.banner_desc_en;

      if (bannerCard && bannerImg && bannerDefault) {
        const customImg = typeof sec.banner_image === 'string' ? sec.banner_image.trim() : '';
        if (customImg && customImg.length > 5) {
          bannerImg.src = customImg;
          bannerImg.style.display = 'block';
          bannerDefault.style.display = 'none';
          bannerCard.classList.add('has-custom-image');
        } else {
          bannerImg.style.display = 'none';
          bannerImg.removeAttribute('src');
          bannerDefault.style.display = '';
          bannerCard.classList.remove('has-custom-image');
        }
      }

      const maxMb = cfg.max_pdf_mb || 5;
      const cvHint = document.getElementById('trCvLimitHint');
      const letterHint = document.getElementById('trLetterLimitHint');
      const limitLabel = isAr ? `PDF فقط • الحد الأقصى ${maxMb} MB` : `PDF only • Max ${maxMb} MB`;
      if (cvHint) cvHint.textContent = limitLabel;
      if (letterHint) letterHint.textContent = limitLabel;

      const tracksEl = document.getElementById('trainingTracksList');
      if (tracksEl) {
        if (activeTypes.length === 0) {
          tracksEl.innerHTML = `<span class="training-track-pill"><span class="training-track-dot"></span>${isAr ? 'برامج تدريبية متعددة' : 'Multiple Training Tracks'}</span>`;
        } else {
          tracksEl.innerHTML = activeTypes.map(t => `
            <span class="training-track-pill">
              <span class="training-track-dot"></span>
              <span>${escapeTextHtml(isAr ? (t.name_ar || t.name_en) : (t.name_en || t.name_ar))}</span>
            </span>
          `).join('');
        }
      }

      ['trType', 'rvTrainingType'].forEach(selectId => {
        const sel = document.getElementById(selectId);
        if (!sel) return;
        const prevVal = sel.value;
        const placeholder = `<option value="">${isAr ? '-- اختر نوع التدريب --' : '-- Select Training Type --'}</option>`;
        sel.innerHTML = placeholder + activeTypes.map(t => {
          const val = t.name_en || t.name_ar || t.id;
          const label = getTypeDisplayName(t, isAr);
          return `<option value="${escapeTextHtml(val)}" data-type-id="${escapeTextHtml(t.id || '')}">${escapeTextHtml(label)}</option>`;
        }).join('');
        if (prevVal && [...sel.options].some(o => o.value === prevVal)) {
          sel.value = prevVal;
        }
      });

      const grid = document.getElementById('testimonialsGrid');
      if (grid) {
        const items = getPublicApprovedTestimonials();
        if (items.length === 0) {
          grid.innerHTML = `
            <div class="reviews-empty-state">
              <div style="font-size:1.5rem; margin-bottom:8px;">⭐</div>
              <span class="t-ar">لا توجد تقييمات معتمدة للعرض بعد — يمكنك مشاركتنا تجربتك عبر زر «أضف تقييمك» أعلاه.</span>
              <span class="t-en">No published trainee reviews yet — share your experience using the "Add Your Review" button above.</span>
            </div>
          `;
        } else {
          grid.innerHTML = items.map(item => {
            const name = String(item.full_name || 'Trainee').trim();
            const initial = escapeTextHtml(name.charAt(0).toUpperCase() || 'T');
            const rating = Math.max(1, Math.min(5, parseInt(item.rating, 10) || 5));
            const starsHtml = Array.from({ length: 5 }, (_, idx) =>
              `<span class="${idx < rating ? 'review-star-on' : 'review-star-off'}">★</span>`
            ).join('');
            return `
              <article class="review-card">
                <div class="review-card-top">
                  <div class="review-avatar" aria-hidden="true">${initial}</div>
                  <div class="review-author-meta">
                    <div class="review-author-name">${escapeTextHtml(name)}</div>
                    <span class="review-type-badge">${escapeTextHtml(item.training_type || '')}</span>
                  </div>
                </div>
                <div class="review-stars" aria-label="${rating} out of 5 stars">${starsHtml}</div>
                <p class="review-comment">“${escapeTextHtml(item.comment || '')}”</p>
              </article>
            `;
          }).join('');
        }
      }
    }

    // ---- Modal Helpers ----
    function openSiteModal(modalEl) {
      if (!modalEl) return;
      modalEl.classList.add('open');
      modalEl.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeSiteModal(modalEl) {
      if (!modalEl) return;
      modalEl.classList.remove('open');
      modalEl.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    // ---- Training Modal & Application Form ----
    const trainingModal = document.getElementById('trainingModal');
    const trainingForm = document.getElementById('trainingApplicationForm');
    const trainingConfirmBox = document.getElementById('trainingConfirmBox');
    const trainingFormError = document.getElementById('trainingFormError');
    const trCvInput = document.getElementById('trCvFile');
    const trLetterInput = document.getElementById('trLetterFile');

    function showTrainingError(msg) {
      if (!trainingFormError) return;
      if (!msg) {
        trainingFormError.textContent = '';
        trainingFormError.classList.remove('show');
      } else {
        trainingFormError.textContent = msg;
        trainingFormError.classList.add('show');
      }
    }

    function resetTrainingFileLabels() {
      const isAr = document.body.classList.contains('lang-ar');
      const cvLbl = document.getElementById('trCvFileName');
      const ltLbl = document.getElementById('trLetterFileName');
      if (cvLbl) cvLbl.textContent = isAr ? 'اختر ملف السيرة الذاتية (PDF)' : 'Choose CV PDF file';
      if (ltLbl) ltLbl.textContent = isAr ? 'اختر خطاب الجامعة (PDF)' : 'Choose University Letter PDF';
    }

    function validatePdfInput(inputEl, maxMb, isAr) {
      const file = inputEl?.files?.[0];
      if (!file) {
        return { ok: false, error: isAr ? 'يرجى إرفاق ملف PDF المطلوب.' : 'Please attach the required PDF file.' };
      }
      const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
      const isPdfMime = !file.type || file.type === 'application/pdf';
      if (!isPdfExt || !isPdfMime) {
        return { ok: false, error: isAr ? `الملف "${file.name}" يجب أن يكون بصيغة PDF فقط.` : `"${file.name}" must be a PDF file.` };
      }
      if (file.size > maxMb * 1024 * 1024) {
        return { ok: false, error: isAr ? `حجم الملف "${file.name}" يتجاوز الحد الأقصى (${maxMb} MB).` : `"${file.name}" exceeds max allowed size (${maxMb} MB).` };
      }
      return { ok: true, file };
    }

    function bindPdfInputLabel(inputEl, labelId) {
      if (!inputEl) return;
      inputEl.addEventListener('change', () => {
        const isAr = document.body.classList.contains('lang-ar');
        const maxMb = getSiteTrainingConfig().max_pdf_mb || 5;
        const lbl = document.getElementById(labelId);
        const check = validatePdfInput(inputEl, maxMb, isAr);
        if (!check.ok) {
          showTrainingError(check.error);
          inputEl.value = '';
          resetTrainingFileLabels();
          return;
        }
        showTrainingError('');
        if (lbl) lbl.textContent = `${check.file.name} (${formatFileBytes(check.file.size)})`;
      });
    }

    bindPdfInputLabel(trCvInput, 'trCvFileName');
    bindPdfInputLabel(trLetterInput, 'trLetterFileName');

    const openTrainingBtn = document.getElementById('openTrainingModalBtn');
    if (openTrainingBtn && trainingModal) {
      openTrainingBtn.addEventListener('click', () => {
        renderTrainingAndTestimonials();
        showTrainingError('');
        if (trainingForm) trainingForm.style.display = 'block';
        if (trainingConfirmBox) trainingConfirmBox.classList.remove('show');
        openSiteModal(trainingModal);
      });
    }

    ['closeTrainingModalBtn', 'cancelTrainingModalBtn', 'trainingDoneBtn'].forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (btn) btn.addEventListener('click', () => closeSiteModal(trainingModal));
    });
    if (trainingModal) {
      trainingModal.addEventListener('click', (e) => {
        if (e.target === trainingModal) closeSiteModal(trainingModal);
      });
    }

    async function saveLocalPdfBlob(appId, docType, file) {
      if (!window.indexedDB || !file) return;
      let bytes = null;
      try {
        bytes = await file.arrayBuffer();
      } catch {
        return;
      }
      return new Promise((resolve) => {
        try {
          const req = window.indexedDB.open('PrevenTechLocalPdfs', 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('files')) {
              db.createObjectStore('files');
            }
          };
          req.onsuccess = (e) => {
            const db = e.target.result;
            const tx = db.transaction('files', 'readwrite');
            tx.objectStore('files').put(
              { bytes, name: file.name || `${docType}.pdf`, type: 'application/pdf' },
              `${appId}_${docType}`
            );
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          };
          req.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    function fileToDataUrl(file) {
      return new Promise((resolve) => {
        try {
          const r = new FileReader();
          r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
          r.onerror = () => resolve('');
          r.readAsDataURL(file);
        } catch {
          resolve('');
        }
      });
    }

    if (trainingForm) {
      trainingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isAr = document.body.classList.contains('lang-ar');
        const submitBtn = document.getElementById('trSubmitBtn');
        const maxMb = getSiteTrainingConfig().max_pdf_mb || 5;

        const fullName = document.getElementById('trFullName').value.trim();
        const email = document.getElementById('trEmail').value.trim();
        const phone = document.getElementById('trPhone').value.trim();
        const university = document.getElementById('trUniversity').value.trim();
        const major = document.getElementById('trMajor').value.trim();
        const gpa = document.getElementById('trGpa').value.trim();
        const typeSelect = document.getElementById('trType');
        const trainingType = typeSelect.value.trim();
        const trainingTypeId = typeSelect.selectedOptions?.[0]?.getAttribute('data-type-id') || '';
        const startDate = document.getElementById('trStartDate').value.trim();
        const duration = document.getElementById('trDuration').value.trim();
        const notes = document.getElementById('trNotes').value.trim();

        if (!fullName || !email || !phone || !university || !major || !gpa || !trainingType || !startDate || !duration) {
          showTrainingError(isAr ? 'الرجاء تعبئة جميع الحقول المطلوبة.' : 'Please fill in all required fields.');
          return;
        }

        const cvCheck = validatePdfInput(trCvInput, maxMb, isAr);
        if (!cvCheck.ok) { showTrainingError(cvCheck.error); return; }
        const letterCheck = validatePdfInput(trLetterInput, maxMb, isAr);
        if (!letterCheck.ok) { showTrainingError(letterCheck.error); return; }

        showTrainingError('');
        const origHtml = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = isAr ? 'جاري رفع الطلب والمرفقات...' : 'Submitting application...';
        }

        try {
          const fd = new FormData();
          fd.append('full_name', fullName);
          fd.append('email', email);
          fd.append('phone', phone);
          fd.append('university', university);
          fd.append('major', major);
          fd.append('gpa', gpa);
          fd.append('training_type_id', trainingTypeId);
          fd.append('training_type', trainingType);
          fd.append('expected_start_date', startDate);
          fd.append('training_duration', duration);
          fd.append('notes', notes);
          fd.append('cv', cvCheck.file);
          fd.append('university_letter', letterCheck.file);

          if (window.PrevenTechCloud && window.PrevenTechCloud.isApiReady && window.PrevenTechCloud.isApiReady()) {
            await window.PrevenTechCloud.submitTrainingApplication(fd);
          } else {
            // Local preview mode fallback (also persist PDF blobs in IndexedDB so Dashboard can open/download them)
            const localAppId = makeLocalRecordId('TRN');
            const [cvUrl, letterUrl] = await Promise.all([
              cvCheck.file.size <= 1500000 ? fileToDataUrl(cvCheck.file) : Promise.resolve(''),
              letterCheck.file.size <= 1500000 ? fileToDataUrl(letterCheck.file) : Promise.resolve(''),
              saveLocalPdfBlob(localAppId, 'cv', cvCheck.file),
              saveLocalPdfBlob(localAppId, 'letter', letterCheck.file)
            ]);
            const localApps = JSON.parse(localStorage.getItem('preventech_training_apps_local_v1') || '[]');
            const baseRecord = {
              id: localAppId,
              full_name: fullName,
              email,
              phone,
              university,
              major,
              gpa,
              training_type_id: trainingTypeId,
              training_type: trainingType,
              expected_start_date: startDate,
              training_duration: duration,
              notes,
              cv_filename: cvCheck.file.name,
              cv_size: cvCheck.file.size,
              letter_filename: letterCheck.file.name,
              letter_size: letterCheck.file.size,
              status: 'new',
              created_at: new Date().toISOString()
            };
            localApps.unshift({
              ...baseRecord,
              cv_data_url: cvUrl || '',
              letter_data_url: letterUrl || ''
            });
            try {
              localStorage.setItem('preventech_training_apps_local_v1', JSON.stringify(localApps));
            } catch {
              localApps[0] = baseRecord;
              localStorage.setItem('preventech_training_apps_local_v1', JSON.stringify(localApps));
            }
          }

          trainingForm.reset();
          resetTrainingFileLabels();
          trainingForm.style.display = 'none';
          if (trainingConfirmBox) trainingConfirmBox.classList.add('show');
          showSiteToast(
            isAr ? 'تم استلام طلب التدريب بنجاح ✅' : 'Training Application Received ✅',
            isAr ? 'تم رفع طلبك ومرفقاتك بنجاح وسيتواصل معك الفريق قريباً.' : 'Your training application has been submitted.',
            'success'
          );
        } catch (err) {
          showTrainingError(err?.message || (isAr ? 'تعذر إرسال الطلب، حاول مرة أخرى.' : 'Failed to submit application. Please try again.'));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
          }
        }
      });
    }

    // ---- Review / Internship Feedback Survey Modal & Submission Form ----
    const reviewModal = document.getElementById('reviewModal');
    const reviewForm = document.getElementById('traineeReviewForm');
    const reviewConfirmBox = document.getElementById('reviewConfirmBox');
    const reviewFormError = document.getElementById('reviewFormError');
    const surveyRatings = { q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 };

    function setSurveyPickerRating(qKey, val) {
      const score = Math.max(1, Math.min(5, parseInt(val, 10) || 5));
      surveyRatings[qKey] = score;
      const picker = document.querySelector(`.pt-star-picker[data-survey-q="${qKey}"]`);
      if (!picker) return;
      picker.querySelectorAll('.pt-star-btn').forEach(btn => {
        const starNum = parseInt(btn.getAttribute('data-star'), 10);
        btn.classList.toggle('active', starNum <= score);
      });
      const lbl = picker.querySelector('.pt-star-value');
      if (lbl) lbl.textContent = `${score} / 5`;
    }

    function resetAllSurveyRatings() {
      ['q1', 'q2', 'q3', 'q4', 'q5'].forEach(k => setSurveyPickerRating(k, 5));
    }

    document.querySelectorAll('.pt-star-picker[data-survey-q]').forEach(picker => {
      const qKey = picker.getAttribute('data-survey-q');
      picker.querySelectorAll('.pt-star-btn').forEach(btn => {
        btn.addEventListener('click', () => setSurveyPickerRating(qKey, btn.getAttribute('data-star')));
      });
    });

    function showReviewError(msg) {
      if (!reviewFormError) return;
      if (!msg) {
        reviewFormError.textContent = '';
        reviewFormError.classList.remove('show');
      } else {
        reviewFormError.textContent = msg;
        reviewFormError.classList.add('show');
      }
    }

    const openReviewBtn = document.getElementById('openReviewModalBtn');
    if (openReviewBtn && reviewModal) {
      openReviewBtn.addEventListener('click', () => {
        renderTrainingAndTestimonials();
        showReviewError('');
        resetAllSurveyRatings();
        if (reviewForm) reviewForm.style.display = 'block';
        if (reviewConfirmBox) reviewConfirmBox.classList.remove('show');
        openSiteModal(reviewModal);
      });
    }

    ['closeReviewModalBtn', 'cancelReviewModalBtn', 'reviewDoneBtn'].forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (btn) btn.addEventListener('click', () => closeSiteModal(reviewModal));
    });
    if (reviewModal) {
      reviewModal.addEventListener('click', (e) => {
        if (e.target === reviewModal) closeSiteModal(reviewModal);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (trainingModal?.classList.contains('open')) closeSiteModal(trainingModal);
        if (reviewModal?.classList.contains('open')) closeSiteModal(reviewModal);
        if (calendlyModal?.classList.contains('open')) closeCalendlyModal();
      }
    });

    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isAr = document.body.classList.contains('lang-ar');
        const submitBtn = document.getElementById('rvSubmitBtn');
        const rawName = (document.getElementById('rvFullName')?.value || '').trim();
        const isAnonymous = !!document.getElementById('rvAnonymous')?.checked || !rawName;
        const fullName = isAnonymous ? (isAr ? 'متدرب في PrevenTech' : 'PrevenTech Trainee') : rawName;
        const typeSelect = document.getElementById('rvTrainingType');
        const trainingType = typeSelect.value.trim();
        const trainingTypeId = typeSelect.selectedOptions?.[0]?.getAttribute('data-type-id') || '';
        const q6 = (document.getElementById('rvComment')?.value || '').trim();
        const q7 = (document.getElementById('rvQ7')?.value || '').trim();
        const q8 = (document.getElementById('rvQ8')?.value || '').trim();
        const q9 = (document.getElementById('rvQ9')?.value || '').trim();
        const q10 = document.querySelector('input[name="rvQ10"]:checked')?.value || 'نعم / Yes';

        if (!trainingType || !q6) {
          showReviewError(isAr ? 'يرجى اختيار نوع التدريب والإجابة على السؤال (6) المطلوب.' : 'Please select training type and answer required question 6.');
          return;
        }

        const avgRating = Math.max(1, Math.min(5, Math.round((surveyRatings.q1 + surveyRatings.q2 + surveyRatings.q3 + surveyRatings.q4 + surveyRatings.q5) / 5)));

        showReviewError('');
        const origHtml = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = isAr ? 'جاري إرسال الاستبيان...' : 'Submitting survey...';
        }

        try {
          const payload = {
            full_name: fullName,
            anonymous: isAnonymous,
            training_type_id: trainingTypeId,
            training_type: trainingType,
            rating: avgRating,
            comment: q6,
            survey: {
              q1_overall: surveyRatings.q1,
              q2_clarity: surveyRatings.q2,
              q3_collaboration: surveyRatings.q3,
              q4_mentorship: surveyRatings.q4,
              q5_skills: surveyRatings.q5,
              q6_liked_most: q6,
              q7_improvements: q7,
              q8_challenges: q8,
              q9_suggestions: q9,
              q10_future_collab: q10
            }
          };

          if (window.PrevenTechCloud && window.PrevenTechCloud.isApiReady && window.PrevenTechCloud.isApiReady()) {
            await window.PrevenTechCloud.submitTestimonial(payload);
          } else {
            const localReviews = JSON.parse(localStorage.getItem('preventech_testimonials_admin_local_v1') || '[]');
            localReviews.push({
              id: makeLocalRecordId('REV'),
              ...payload,
              status: 'pending',
              hidden: false,
              sort_order: localReviews.length + 1,
              source: 'website',
              created_at: new Date().toISOString()
            });
            localStorage.setItem('preventech_testimonials_admin_local_v1', JSON.stringify(localReviews));
          }

          reviewForm.reset();
          resetAllSurveyRatings();
          reviewForm.style.display = 'none';
          if (reviewConfirmBox) reviewConfirmBox.classList.add('show');
          showSiteToast(
            isAr ? 'تم استلام الاستبيان بنجاح ★' : 'Survey Submitted ★',
            isAr ? 'شكرًا لمشاركتكم، آراؤكم تصنع فرقًا وتساعدنا على التطور.' : 'Thank you! Your feedback has been received for review.',
            'success'
          );
        } catch (err) {
          showReviewError(err?.message || (isAr ? 'تعذر إرسال الاستبيان، حاول مرة أخرى.' : 'Failed to submit survey. Please try again.'));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
          }
        }
      });
    }

    renderTrainingAndTestimonials();
    window.addEventListener('storage', renderTrainingAndTestimonials);
    window.addEventListener('preventech:trainingremote', renderTrainingAndTestimonials);