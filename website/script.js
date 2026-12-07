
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
    });

    // ---- theme toggle (light / dark) ----
    const themeToggle = document.getElementById('themeToggle');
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
      const headerLogo = currentMode === 'light' ? light : dark;
      document.querySelectorAll('.brand img').forEach(img => {
        if (img.getAttribute('src') !== headerLogo) img.src = headerLogo;
      });
      // Footer always uses a dark (--deep) background in both themes
      document.querySelectorAll('.footer-brand img').forEach(img => {
        if (img.getAttribute('src') !== dark) img.src = dark;
      });
    }
    function applyTheme(mode) {
      html.setAttribute('data-theme', mode);
      try { localStorage.setItem('preventech-theme', mode); } catch (e) { }
      applyThemeBrandLogos(mode);
    }
    let savedTheme = null;
    try { savedTheme = localStorage.getItem('preventech-theme'); } catch (e) { }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));
    themeToggle.addEventListener('click', () => {
      const current = html.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // ---- booking: calendar ----
    const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const DAYS_AR = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();
    let selectedDate = null; // {y,m,d}

    const calGrid = document.getElementById('calGrid');
    const calDayNames = document.getElementById('calDayNames');
    const calMonthLabel = document.getElementById('calMonthLabel');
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

        // Contact Info (Synced across Contact Section AND Footer)
        if (data.contact) {
          const emailEl = document.getElementById('footerEmailDisplay');
          const phoneEl = document.getElementById('footerPhoneDisplay');
          const locEl = document.getElementById('footerLocDisplay');
          const contactEmailEl = document.getElementById('contactEmailDisplay');
          const contactPhoneEl = document.getElementById('contactPhoneDisplay');
          const contactLocAr = document.getElementById('contactLocAr');
          const contactLocEn = document.getElementById('contactLocEn');

          if (data.contact.email) {
            const safeEmail = escapeTextHtml(data.contact.email);
            if (emailEl) emailEl.innerHTML = `✉ ${safeEmail}`;
            if (contactEmailEl) contactEmailEl.innerHTML = `<span class="ic">✉</span> ${safeEmail}`;
          }
          if (data.contact.phone) {
            const safePhone = escapeTextHtml(data.contact.phone);
            if (phoneEl) phoneEl.innerHTML = `☎ ${safePhone}`;
            if (contactPhoneEl) contactPhoneEl.innerHTML = `<span class="ic">☎</span> ${safePhone}`;
          }
          if (data.contact.location) {
            const safeLoc = escapeTextHtml(data.contact.location);
            if (locEl) locEl.innerHTML = `📍 ${safeLoc}`;
            if (contactLocAr) contactLocAr.textContent = data.contact.location;
            if (contactLocEn && data.contact.location !== 'الرياض، المملكة العربية السعودية') {
              contactLocEn.textContent = data.contact.location;
            }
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
      } catch (e) { }
    }

    applyCmsDataToLandingPage();
    window.addEventListener('storage', applyCmsDataToLandingPage);