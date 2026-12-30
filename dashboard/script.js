    // ---- Reusable Custom Toast System (Replaces Native alert) ----
    function showToast(title, message, type = 'success') {
      const container = document.getElementById('toastContainer');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = `toast-card toast-${type}`;

      const icon = type === 'success' ? '✅' : type === 'warning' ? '⚠️' : type === 'danger' ? '❌' : 'ℹ️';
      const iconBg = type === 'success' ? 'rgba(46,189,133,0.14)' : type === 'danger' ? 'rgba(255,82,82,0.14)' : 'rgba(151,80,255,0.14)';
      const iconColor = type === 'success' ? 'var(--success)' : type === 'danger' ? 'var(--danger)' : 'var(--purple-deep)';

      toast.innerHTML = `
      <div style="width:40px; height:40px; border-radius:12px; background:${iconBg}; color:${iconColor}; display:flex; align-items:center; justify-content:center; font-size:1.15rem; flex:none;">
        ${icon}
      </div>
      <div style="display:flex; flex-direction:column; gap:2px; flex:1;">
        <b style="font-size:.92rem; font-weight:800; color:var(--ink);">${title}</b>
        <span style="font-size:.82rem; color:var(--ink-soft); line-height:1.3;">${message}</span>
      </div>
      <button class="close-toast-btn" style="font-size:1.1rem; opacity:.6; cursor:pointer; background:none; border:none; color:var(--ink);">✕</button>
    `;

      toast.querySelector('.close-toast-btn').onclick = () => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 300);
      };

      container.appendChild(toast);
      setTimeout(() => {
        if (toast.parentElement) {
          toast.classList.add('toast-exit');
          setTimeout(() => toast.remove(), 300);
        }
      }, 4200);
    }

    // ---- Reusable Custom Confirm System (Replaces Native confirm) ----
    function showConfirm(title, message, onConfirm) {
      const modal = document.getElementById('customConfirmModal');
      const titleEl = document.getElementById('confirmTitle');
      const msgEl = document.getElementById('confirmMessage');
      const okBtn = document.getElementById('confirmOkBtn');
      const cancelBtn = document.getElementById('confirmCancelBtn');

      if (!modal) return;
      titleEl.textContent = title;
      msgEl.textContent = message;
      modal.classList.add('open');

      const cleanup = () => {
        modal.classList.remove('open');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
      };

      okBtn.onclick = () => {
        cleanup();
        if (onConfirm) onConfirm();
      };
      cancelBtn.onclick = cleanup;
    }

    // ---- Logout Button Handler ----
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        const isAr = document.body.classList.contains('lang-ar');
        showConfirm(
          isAr ? 'تأكيد تسجيل الخروج' : 'Confirm Sign Out',
          isAr ? 'هل أنت تأكد من الخروج من لوحة تحكم PrevenTech والعودة لشاشة الدخول؟' : 'Are you sure you want to sign out of PrevenTech Dashboard?',
          () => {
            showToast(isAr ? 'تم تسجيل الخروج' : 'Signed Out', isAr ? 'جاري إغلاق الجلسة ومسح مفتاح الجلسة...' : 'Signing out and clearing session key...', 'success');
            setTimeout(() => {
              if (window.PrevenTechDashboardCloud?.logoutApi) {
                window.PrevenTechDashboardCloud.logoutApi();
              } else {
                localStorage.removeItem('preventech_admin_api_key_v1');
                location.reload();
              }
            }, 800);
          }
        );
      });
    }

    // ---- SPA Navigation Tabs ----
    function initNavTriggers() {
      const navTriggers = document.querySelectorAll('.sidebar .nav-item, .nav-trigger');
      const pageViews = document.querySelectorAll('.page-view');

      navTriggers.forEach(item => {
        item.addEventListener('click', (e) => {
          e.preventDefault();
          const targetTab = item.getAttribute('data-tab');
          if (!targetTab) return;

          document.querySelectorAll('.sidebar .nav-item').forEach(i => i.classList.remove('active'));
          const activeNav = document.querySelector(`.sidebar .nav-item[data-tab="${targetTab}"]`);
          if (activeNav) activeNav.classList.add('active');

          pageViews.forEach(view => {
            view.classList.remove('active');
            if (view.id === `view-${targetTab}`) {
              view.classList.add('active');
              if (targetTab === 'cms' && typeof loadCmsFromStorage === 'function') {
                loadCmsFromStorage();
              }
            }
          });

          // Mobile close sidebar
          if (window.innerWidth <= 1024) {
            const sb = document.getElementById('sidebar');
            if (sb) sb.classList.remove('open');
          }
        });
      });
    }
    initNavTriggers();

    // ---- Sidebar Toggle & Close (Mobile / Tablet) ----
    const toggleSidebar = document.getElementById('toggleSidebar');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');
    const sidebar = document.getElementById('sidebar');

    if (toggleSidebar && sidebar) {
      toggleSidebar.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebar.classList.toggle('open');
      });
    }

    if (closeSidebarBtn && sidebar) {
      closeSidebarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebar.classList.remove('open');
      });
    }

    // ---- Theme Toggle (Light / Dark) ----
    const html = document.documentElement;
    const themeToggle = document.getElementById('themeToggle');
    const iconSun = themeToggle.querySelector('.icon-sun');
    const iconMoon = themeToggle.querySelector('.icon-moon');

    function applyTheme(mode) {
      html.setAttribute('data-theme', mode);
      if (mode === 'dark') {
        iconSun.style.display = 'block';
        iconMoon.style.display = 'none';
      } else {
        iconSun.style.display = 'none';
        iconMoon.style.display = 'block';
      }
      try { localStorage.setItem('preventech-dash-theme', mode); } catch (e) { }
      if (typeof applyDashboardLogos === 'function') applyDashboardLogos(mode);
    }

    let savedTheme = null;
    try { savedTheme = localStorage.getItem('preventech-dash-theme'); } catch (e) { }
    applyTheme(savedTheme || 'dark');

    themeToggle.addEventListener('click', () => {
      const current = html.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // ---- Language Toggle (AR / EN) ----
    const body = document.body;
    const langToggle = document.getElementById('langToggle');
    const sidebarLangToggle = document.getElementById('sidebarLangToggle');

    function toggleLanguage() {
      const isAr = body.classList.contains('lang-ar');
      if (isAr) {
        body.classList.remove('lang-ar'); body.classList.add('lang-en');
        html.setAttribute('lang', 'en'); html.setAttribute('dir', 'ltr');
        document.querySelectorAll('.lang-toggle').forEach(el => {
          el.querySelector('[data-lang="en"]').classList.add('active');
          el.querySelector('[data-lang="ar"]').classList.remove('active');
        });
      } else {
        body.classList.remove('lang-en'); body.classList.add('lang-ar');
        html.setAttribute('lang', 'ar'); html.setAttribute('dir', 'rtl');
        document.querySelectorAll('.lang-toggle').forEach(el => {
          el.querySelector('[data-lang="ar"]').classList.add('active');
          el.querySelector('[data-lang="en"]').classList.remove('active');
        });
      }
    }

    if (langToggle) langToggle.addEventListener('click', toggleLanguage);
    if (sidebarLangToggle) sidebarLangToggle.addEventListener('click', toggleLanguage);

    // ---- Sidebar Logout Button ----
    const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
    if (sidebarLogoutBtn) {
      sidebarLogoutBtn.addEventListener('click', () => {
        const isAr = body.classList.contains('lang-ar');
        showConfirm(
          isAr ? 'تأكيد تسجيل الخروج' : 'Confirm Sign Out',
          isAr ? 'هل أنت تأكد من تسجيل الخروج من جلسة النظام الخاصة بك؟' : 'Are you sure you want to sign out of your current session?',
          () => {
            showToast(
              isAr ? 'تم تسجيل الخروج' : 'Signed Out',
              isAr ? 'تم إنهاء الجلسة بنجاح.' : 'Session ended successfully.',
              'info'
            );
            setTimeout(() => {
              if (window.PrevenTechDashboardCloud?.logoutApi) {
                window.PrevenTechDashboardCloud.logoutApi();
              } else {
                localStorage.removeItem('preventech_admin_api_key_v1');
                location.reload();
              }
            }, 800);
          }
        );
      });
    }

    // ---- Modal Viewer Logic ----
    const scanModal = document.getElementById('scanModal');
    const closeModal = document.getElementById('closeModal');
    const modalPatientName = document.getElementById('modalPatientName');

    function initScanBtns() {
      document.querySelectorAll('.open-scan-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const name = btn.getAttribute('data-name');
          const isAr = document.body.classList.contains('lang-ar');
          modalPatientName.textContent = isAr ? `تقرير فحص المريض: ${name}` : `Patient Scan Report: ${name}`;
          scanModal.classList.add('open');
        });
      });
    }
    initScanBtns();

    closeModal.addEventListener('click', () => scanModal.classList.remove('open'));
    scanModal.addEventListener('click', (e) => { if (e.target === scanModal) scanModal.classList.remove('open'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (scanModal) scanModal.classList.remove('open');
        if (dailyReportModal) dailyReportModal.classList.remove('open');
        if (recordDetailsModal) recordDetailsModal.classList.remove('open');
      }
    });

    // ---- Daily Executive PDF Report Modal Logic ----
    const dailyReportModal = document.getElementById('dailyReportModal');
    const openDailyReportBtn = document.getElementById('openDailyReportBtn');
    const closeDailyReportModal = document.getElementById('closeDailyReportModal');

    if (openDailyReportBtn && dailyReportModal) {
      openDailyReportBtn.addEventListener('click', () => {
        const isAr = document.body.classList.contains('lang-ar');
        showToast(isAr ? 'توليد التقرير السريري' : 'Generating Report', isAr ? 'جاري إعداد وتأطير التقرير التنفيذي اليومي بصيغة PDF...' : 'Preparing daily executive PDF report...', 'info');
        dailyReportModal.classList.add('open');
      });
    }

    if (closeDailyReportModal) {
      closeDailyReportModal.addEventListener('click', () => dailyReportModal.classList.remove('open'));
    }
    if (dailyReportModal) {
      dailyReportModal.addEventListener('click', (e) => { if (e.target === dailyReportModal) dailyReportModal.classList.remove('open'); });
    }

    // ---- New Consultation Modal & Save Engine ----
    const newConsultationModal = document.getElementById('newConsultationModal');
    const openNewConsultationBtn = document.getElementById('openNewConsultationBtn');
    const closeNewConsultationModal = document.getElementById('closeNewConsultationModal');
    const cancelConsultationBtn = document.getElementById('cancelConsultationBtn');

    if (openNewConsultationBtn && newConsultationModal) {
      openNewConsultationBtn.addEventListener('click', () => {
        newConsultationModal.classList.add('open');
      });
    }

    [closeNewConsultationModal, cancelConsultationBtn].forEach(btn => {
      if (btn) btn.addEventListener('click', () => newConsultationModal.classList.remove('open'));
    });

    if (newConsultationModal) {
      newConsultationModal.addEventListener('click', (e) => { if (e.target === newConsultationModal) newConsultationModal.classList.remove('open'); });
    }

    function saveNewConsultation() {
      const clientNameInput = document.getElementById('consultClientName');
      const clientName = clientNameInput ? clientNameInput.value.trim() : '';
      const topic = document.getElementById('consultTopic').value;
      const date = document.getElementById('consultDate').value;
      const time = document.getElementById('consultTime').value;
      const doctor = document.getElementById('consultDoctor').value;
      const isAr = document.body.classList.contains('lang-ar');

      if (!clientName) {
        showToast(isAr ? 'خطأ في المدخلات' : 'Validation Error', isAr ? 'الرجاء كتابة اسم الجهة الصحية أو العميل.' : 'Please enter facility/client name.', 'danger');
        return;
      }

      const bookings = getStoredArray('preventech_bookings');
      bookings.unshift({
        id: 'BK-' + Math.floor(1000 + Math.random() * 9000),
        name: clientName,
        org: clientName,
        email: '-',
        phone: doctor,
        solution: topic,
        date: date,
        time: time,
        notes: isAr ? 'تمت الجدولة من لوحة التحكم' : 'Scheduled from dashboard',
        status: 'مؤكدة'
      });
      localStorage.setItem('preventech_bookings', JSON.stringify(bookings));
      window.dispatchEvent(new Event('storage'));
      renderLiveDashboardBookings();
      renderLiveDashboardNotifications();

      newConsultationModal.classList.remove('open');
      document.getElementById('newConsultationForm').reset();

      showToast(
        isAr ? 'جدولة استشارة جديدة 📅' : 'Consultation Scheduled 📅',
        isAr ? `تم حفظ وتأكيد موعد الاستشارة مع (${clientName}) بنجاح وإضافتها لجدول المواعيد!` : `Consultation with ${clientName} scheduled successfully!`,
        'success'
      );
    }

    // ---- Direct PDF Download Generator via html2pdf.js ----
    function downloadDailyReportPDF() {
      const reportElement = document.getElementById('dailyReportPrintContent');
      if (!reportElement) return;

      const isAr = document.body.classList.contains('lang-ar');
      showToast(isAr ? 'جاري التنزيل المباشر' : 'Direct Download Started', isAr ? 'جاري معالجة المستند وتنزيل ملف PDF المباشر على جهازك...' : 'Processing document and downloading PDF file...', 'info');

      const opt = {
        margin: [10, 10, 10, 10],
        filename: 'PrevenTech_Daily_Executive_Report_2026-07-25.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true, backgroundColor: '#FFFFFF' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      if (typeof html2pdf !== 'undefined') {
        html2pdf().set(opt).from(reportElement).save().then(() => {
          showToast(isAr ? 'تم التنزيل بنجاح 📥' : 'Download Complete 📥', isAr ? 'تم حفظ ملف PDF المباشر بنجاح على جهازك!' : 'PDF file downloaded successfully!', 'success');
        }).catch(err => {
          console.error('PDF export error:', err);
          window.print();
        });
      } else {
        window.print();
      }
    }

    // ---- Real Storage & Leads Excel Export Helpers ----
    function getStoredArray(key) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    window.exportLeadsExcel = function () {
      const isAr = document.body.classList.contains('lang-ar');
      const leads = getStoredArray('preventech_leads');

      if (leads.length === 0) {
        showToast(
          isAr ? 'لا توجد رسائل' : 'No Leads Found',
          isAr ? 'لا توجد رسائل أو استفسارات حقيقية لتصديرها حالياً.' : 'There are no real leads to export right now.',
          'warning'
        );
        return;
      }

      const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      let csvContent = '\uFEFF';
      csvContent += 'ID,Name,Title,Organization,Email,Phone,Inquiry,Solution,Message,Date\n';

      leads.forEach(l => {
        csvContent += [
          l.id, l.name, l.title, l.org, l.email, l.phone,
          l.inquiry, l.solution, l.message, l.date || l.timestamp
        ].map(escapeCsv).join(',') + '\n';
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `PrevenTech_Leads_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(
        isAr ? 'تصدير القائمة' : 'Export Complete',
        isAr ? `تم تصدير ${leads.length} رسالة حقيقية بنجاح.` : `Exported ${leads.length} real leads successfully.`,
        'success'
      );
    };

    // ---- Search Instant Dropdown (Real Bookings & Leads Only) ----
    function getRealSearchData() {
      const bookings = getStoredArray('preventech_bookings').map(b => ({
        type: 'booking',
        id: b.id,
        name: b.name || b.org || 'حجز',
        org: b.org || '',
        info: `${b.solution || 'استشارة'} • ${b.date || ''} ${b.time || ''}`.trim(),
        action: 'booking'
      }));

      const leads = getStoredArray('preventech_leads').map(l => ({
        type: 'lead',
        id: l.id,
        name: l.name || l.org || 'استفسار',
        org: l.org || '',
        info: `${l.inquiry || 'رسالة تواصل'} • ${l.email || ''}`.trim(),
        action: 'lead'
      }));

      return [...bookings, ...leads];
    }

    const searchInput = document.getElementById('searchInput');
    const searchInputEn = document.getElementById('searchInputEn');
    const searchDropdown = document.getElementById('searchDropdown');
    const mobileSearchModal = document.getElementById('mobileSearchModal');
    const closeMobileSearchModal = document.getElementById('closeMobileSearchModal');
    const mobileSearchInput = document.getElementById('mobileSearchInput');
    const mobileSearchInputEn = document.getElementById('mobileSearchInputEn');
    const mobileSearchDropdown = document.getElementById('mobileSearchDropdown');

    if (closeMobileSearchModal) {
      closeMobileSearchModal.addEventListener('click', () => mobileSearchModal.classList.remove('open'));
    }
    if (mobileSearchModal) {
      mobileSearchModal.addEventListener('click', (e) => { if (e.target === mobileSearchModal) mobileSearchModal.classList.remove('open'); });
    }

    function handleSearch(query, isMobile = false) {
      const targetDropdown = isMobile ? mobileSearchDropdown : searchDropdown;
      if (!targetDropdown) return;

      const q = query.trim().toLowerCase();
      if (!q) {
        if (!isMobile) targetDropdown.classList.remove('open');
        targetDropdown.innerHTML = isMobile ? `
        <div style="text-align:center; padding:20px; color:var(--ink-soft); font-size:.85rem;" class="t-ar">اكتب كلمة البحث للوصول الفوري للحجوزات والرسائل الواردة...</div>
        <div style="text-align:center; padding:20px; color:var(--ink-soft); font-size:.85rem;" class="t-en">Type your search query to find real bookings and inquiries...</div>
      ` : '';
        return;
      }

      const isAr = document.body.classList.contains('lang-ar');
      const searchData = getRealSearchData();
      const filtered = searchData.filter(item =>
        item.name.toLowerCase().includes(q) ||
        item.org.toLowerCase().includes(q) ||
        item.info.toLowerCase().includes(q) ||
        String(item.id || '').toLowerCase().includes(q)
      );

      if (filtered.length === 0) {
        targetDropdown.innerHTML = `
        <div style="text-align:center; padding:20px; color:var(--ink-soft); font-size:.88rem;">
          ${isAr ? 'لم يتم العثور على نتائج حقيقية تطابق "' + query + '"' : 'No real records found for "' + query + '"'}
        </div>
      `;
      } else {
        let html = `<div class="search-group-title">${isAr ? 'نتائج البحث المطابقة (' + filtered.length + ')' : 'Search Results (' + filtered.length + ')'}</div>`;
        filtered.forEach(item => {
          const icon = item.type === 'booking' ? '📅' : '📩';
          const badgeText = item.type === 'booking' ? (isAr ? 'موعد' : 'Booking') : (isAr ? 'رسالة' : 'Lead');

          html += `
          <div class="search-result-item" data-action="${item.action}" data-id="${item.id || ''}">
            <div class="search-result-icon">${icon}</div>
            <div class="search-result-info">
              <span class="search-result-name">${item.name}${item.org ? ' — ' + item.org : ''}</span>
              <span class="search-result-sub">${item.info}</span>
            </div>
            <span class="search-badge risk-low">${badgeText}</span>
          </div>
        `;
        });
        targetDropdown.innerHTML = html;

        targetDropdown.querySelectorAll('.search-result-item').forEach(el => {
          el.addEventListener('click', () => {
            const action = el.getAttribute('data-action');
            const id = el.getAttribute('data-id');
            if (action === 'booking' && id) {
              window.viewBookingDetails(id);
            } else if (action === 'lead' && id) {
              window.viewLeadDetails(id);
            }
            if (isMobile) {
              mobileSearchModal.classList.remove('open');
            } else {
              targetDropdown.classList.remove('open');
            }
          });
        });
      }
      if (!isMobile) targetDropdown.classList.add('open');
    }

    [searchInput, searchInputEn].forEach(input => {
      if (input) {
        input.addEventListener('focus', (e) => {
          if (window.innerWidth <= 820) {
            input.blur();
            mobileSearchModal.classList.add('open');
            const activeMobileInput = document.body.classList.contains('lang-ar') ? mobileSearchInput : mobileSearchInputEn;
            if (activeMobileInput) setTimeout(() => activeMobileInput.focus(), 150);
          } else if (e.target.value.trim()) {
            handleSearch(e.target.value, false);
          }
        });
        input.addEventListener('input', (e) => {
          if (window.innerWidth > 820) handleSearch(e.target.value, false);
        });
      }
    });

    [mobileSearchInput, mobileSearchInputEn].forEach(input => {
      if (input) {
        input.addEventListener('input', (e) => handleSearch(e.target.value, true));
      }
    });

    // Ctrl + K shortcut focus
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (window.innerWidth <= 820) {
          mobileSearchModal.classList.add('open');
          const activeMobileInput = document.body.classList.contains('lang-ar') ? mobileSearchInput : mobileSearchInputEn;
          if (activeMobileInput) setTimeout(() => activeMobileInput.focus(), 150);
        } else {
          const activeInput = document.body.classList.contains('lang-ar') ? searchInput : searchInputEn;
          if (activeInput) activeInput.focus();
        }
      }
      if (e.key === 'Escape') {
        searchDropdown.classList.remove('open');
        if (mobileSearchModal) mobileSearchModal.classList.remove('open');
      }
    });

    // Close search dropdown on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrapper')) searchDropdown.classList.remove('open');
    });

    // ---- Notifications Page Filter Pills & Mark Read Logic ----
    const notifBadge = document.getElementById('notifBadge');
    const sidebarNotifBadge = document.getElementById('sidebarNotifBadge');
    const pageMarkReadBtn = document.getElementById('pageMarkReadBtn');
    const pageNotifTotalCount = document.getElementById('pageNotifTotalCount');

    const notifPageFilterPills = document.querySelectorAll('.notif-filter-pill');
    notifPageFilterPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        notifPageFilterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const filter = pill.getAttribute('data-page-filter');

        document.querySelectorAll('.page-notif-card').forEach(item => {
          if (filter === 'all' || item.getAttribute('data-page-type') === filter) {
            item.style.display = 'flex';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });

    if (pageMarkReadBtn) {
      pageMarkReadBtn.addEventListener('click', () => {
        const isAr = document.body.classList.contains('lang-ar');
        document.querySelectorAll('.page-notif-card.unread').forEach(item => item.classList.remove('unread'));
        if (notifBadge) notifBadge.style.display = 'none';
        if (sidebarNotifBadge) sidebarNotifBadge.textContent = '0';
        showToast(isAr ? 'الإشعارات' : 'Notifications', isAr ? 'تم تحديد جميع الإشعارات كمقروءة وتصفير الشارات.' : 'All notifications marked as read.', 'success');
      });
    }

    // ---- User Profile Dropdown Logic ----
    const profileTriggerBtn = document.getElementById('profileTriggerBtn');
    const profileDropdown = document.getElementById('profileDropdown');
    const sidebarUserBtn = document.querySelector('.sidebar-user');

    function toggleProfileDropdown(e) {
      if (e) e.stopPropagation();
      if (profileDropdown) profileDropdown.classList.toggle('open');
    }

    if (profileTriggerBtn) profileTriggerBtn.addEventListener('click', toggleProfileDropdown);
    if (sidebarUserBtn) sidebarUserBtn.addEventListener('click', toggleProfileDropdown);

    if (profileDropdown) {
      profileDropdown.querySelectorAll('.profile-menu-item').forEach(item => {
        item.addEventListener('click', () => {
          profileDropdown.classList.remove('open');
          if (window.innerWidth <= 820) {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.remove('open');
          }
        });
      });
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#profileTriggerBtn') && !e.target.closest('#profileDropdown') && !e.target.closest('.sidebar-user')) {
        if (profileDropdown) profileDropdown.classList.remove('open');
      }
    });

    // ================= SIMPLE WEBSITE CONTENT EDITOR ENGINE =================
    const CMS_STORAGE_KEY = 'preventech_cms_data';

    const defaultWhyItems = [
      { num: '01', ar: 'حلول مدعومة بالذكاء الاصطناعي', en: 'Artificial Intelligence' },
      { num: '02', ar: 'تطوير برمجيات طبية متخصصة', en: 'Digital Health Innovation' },
      { num: '03', ar: 'تصميم مرتكز على احتياجات المستخدم', en: 'Clinical Decision Support' },
      { num: '04', ar: 'الاعتماد على البيانات في اتخاذ القرار', en: 'Healthcare Operations Intelligence' },
      { num: '05', ar: 'الالتزام بأفضل الممارسات التنظيمية', en: 'Data-Driven Solutions' },
      { num: '06', ar: 'التركيز على الابتكار المستدام', en: 'Regulatory Readiness' },
      { num: '07', ar: 'تقنيات الرعاية الصحية الآمنة', en: 'Secure Healthcare Technologies' }
    ];

    const defaultProjects = [
      {
        id: 'moeentech',
        brand: "Mo'eenTech",
        tagline_ar: 'برنامج طبي ذكي (SaMD)',
        tagline_en: 'AI-Powered Software as a Medical Device',
        title_ar: 'ذكاء اصطناعي للكشف المبكر عن مضاعفات القدم السكرية',
        title_en: 'AI-Powered Diabetic Foot Care',
        desc_ar: "Mo'eenTech هو برنامج طبي ذكي (Software as a Medical Device) يعتمد على الذكاء الاصطناعي لمساعدة مقدمي الرعاية الصحية في الكشف المبكر عن مضاعفات القدم السكرية، وتقييم مستوى الخطورة، وترتيب أولويات المرضى، ودعم اتخاذ القرار السريري.",
        desc_en: "Mo'eenTech is an Artificial Intelligence-powered Software as a Medical Device (SaMD) designed to support healthcare professionals in the early detection of diabetic foot complications, automated risk assessment, patient prioritization, and remote monitoring.",
        features_ar: [
          'تحليل صور القدم بالذكاء الاصطناعي',
          'تقييم مستوى خطورة المرضى',
          'دعم اتخاذ القرار السريري',
          'ترتيب أولويات المرضى',
          'المتابعة عن بُعد',
          'لوحة تحكم لمقدمي الرعاية الصحية',
          'تحسين جودة الرعاية الوقائية'
        ],
        features_en: [
          'AI-powered medical image analysis',
          'Diabetic foot risk assessment',
          'Clinical decision support',
          'Patient prioritization',
          'Remote patient monitoring',
          'Healthcare provider dashboard',
          'Preventive care support'
        ],
        image: ''
      },
      {
        id: 'healora',
        brand: 'Healora',
        tagline_ar: 'منصة تشغيل المستشفيات الذكية',
        tagline_en: 'Intelligent Hospital Operations Platform',
        title_ar: 'منصة ذكية لتحسين تدفق المرضى ورفع كفاءة تشغيل المستشفيات',
        title_en: 'Intelligent Hospital Operations Platform',
        desc_ar: 'Healora هي منصة تعتمد على الذكاء الاصطناعي لتحليل بيانات المستشفيات بشكل لحظي، والتنبؤ بحركة المرضى وأوقات الخروج، وإرسال تنبيهات استباقية تساعد على تحسين إدارة الأسرة، وتقليل الاختناقات التشغيلية، ورفع كفاءة استخدام الموارد.',
        desc_en: 'Healora is an AI-powered platform designed to optimize hospital operations through real-time data analysis, predictive patient flow management, and intelligent discharge planning. By leveraging Artificial Intelligence, Healora helps hospitals reduce discharge delays, improve bed utilization, optimize resource allocation, and enhance operational efficiency.',
        features_ar: [
          'التنبؤ بوقت خروج المرضى',
          'تحسين إدارة الأسرة',
          'مراقبة تدفق المرضى لحظيًا',
          'تنبيهات ذكية استباقية',
          'تحسين توزيع الكوادر',
          'التكامل مع أنظمة المستشفيات عبر HL7 FHIR',
          'حماية البيانات من خلال التشفير وتجهيل الهوية'
        ],
        features_en: [
          'Predictive patient discharge',
          'Bed management optimization',
          'Real-time patient flow monitoring',
          'Intelligent predictive alerts',
          'Resource allocation recommendations',
          'HL7 FHIR integration',
          'Secure and privacy-focused data management'
        ],
        image: ''
      }
    ];

    let cmsData = {
      hero: {
        title_ar: 'نقود التحول الصحي عبر حلول تقنية مبتكرة',
        title_en: 'Leading Healthcare Transformation Through Innovative Technology',
        desc_ar: 'نطوّر تقنيات صحية ذكية تجمع بين الابتكار والذكاء الاصطناعي لتحسين جودة الرعاية الصحية، ودعم اتخاذ القرار السريري، وتمكين منظومة صحية أكثر كفاءة واستدامة.',
        desc_en: 'We develop intelligent healthcare technologies powered by Artificial Intelligence to enhance the quality of care, support clinical decision-making, and enable a more efficient and sustainable healthcare ecosystem.',
        img: 'logo.png',
        img_dark: 'logo.png',
        img_light: ''
      },
      about: {
        title_ar: 'نبتكر حلولًا صحية تصنع أثرًا',
        title_en: 'Innovating Healthcare with Purpose',
        p1_ar: 'PrevenTech هي شركة سعودية متخصصة في التقنية الصحية (HealthTech)، نطوّر حلولًا رقمية مبتكرة تعتمد على الذكاء الاصطناعي لمعالجة التحديات الصحية وتحسين كفاءة منظومة الرعاية الصحية.',
        p1_en: 'PrevenTech is a Saudi HealthTech company dedicated to developing innovative digital healthcare solutions powered by Artificial Intelligence.'
      },
      projects: JSON.parse(JSON.stringify(defaultProjects)),
      why_items: JSON.parse(JSON.stringify(defaultWhyItems)),
      achievements: {
        title_ar: 'PrevenTech ضمن المعسكر التدريبي الوطني للذكاء الاصطناعي الصحي',
        title_en: 'PrevenTech at the National Healthcare AI Sandbox Boot Camp',
        desc_ar: 'شاركت PrevenTech في المعسكر التدريبي للبيئة التجريبية الوطنية للذكاء الاصطناعي في الصحة، بإشراف الشؤون الصحية بوزارة الحرس الوطني (MNGHA)، وتنظيم هيئة المنشآت الصغيرة والمتوسطة (منشآت)، بالشراكة مع الهيئة السعودية للبيانات والذكاء الاصطناعي (SDAIA)، والمركز الوطني لتنمية التقنية (NTDP)، والهيئة العامة للغذاء والدواء، إلى جانب Siemens Healthineers وHUMAIN وجهات رائدة أخرى، خلال الفترة من 19 أبريل حتى 18 يونيو 2026.',
        desc_en: 'PrevenTech took part in the National Healthcare AI Sandbox Boot Camp, held under the supervision of the Ministry of National Guard Health Affairs (MNGHA) and organized by Monsha\'at in partnership with SDAIA, NTDP, the Saudi Food & Drug Authority, Siemens Healthineers, HUMAIN, and other leading organizations, running from April 19 to June 18, 2026.',
        pills: [
          { icon: '🏛️', title_ar: 'إشراف وتنظيم رسمي', title_en: 'Official Governance', desc_ar: 'MNGHA • منشآت • SDAIA', desc_en: 'MNGHA • Monsha\'at • SDAIA' },
          { icon: '🗓️', title_ar: 'مدة المعسكر', title_en: 'Boot Camp Duration', desc_ar: '19 أبريل - 18 يونيو 2026', desc_en: 'April 19 - June 18, 2026' },
          { icon: '🤝', title_ar: 'شركاء التقنية', title_en: 'Global Tech Partners', desc_ar: 'Siemens Healthineers & HUMAIN', desc_en: 'Siemens Healthineers & HUMAIN' },
          { icon: '🏆', title_ar: 'الاعتماد التقني', title_en: 'AI Certification', desc_ar: 'البيئة التجريبية الوطنية (Sandbox)', desc_en: 'National Health AI Sandbox' }
        ],
        gallery: [
          '',
          '',
          '',
          '',
          ''
        ]
      }
    };

    // Hero Logo Upload Dropzones (Dark & Light Mode)
    const HERO_LOGO_SLOTS = {
      dark: {
        dropzoneId: 'heroDarkLogoDropzone',
        inputId: 'cms_hero_dark_logo_input',
        placeholderId: 'darkLogoPlaceholder',
        previewBoxId: 'darkLogoPreviewContainer',
        previewImgId: 'darkLogoPreviewImg',
        previewNameId: 'darkLogoPreviewName',
        changeBtnId: 'changeDarkLogoBtn',
        resetBtnId: 'resetDarkLogoBtn',
        labelAr: 'الوضع الداكن 🌙',
        fallbackSrc: 'logo.png'
      },
      light: {
        dropzoneId: 'heroLightLogoDropzone',
        inputId: 'cms_hero_light_logo_input',
        placeholderId: 'lightLogoPlaceholder',
        previewBoxId: 'lightLogoPreviewContainer',
        previewImgId: 'lightLogoPreviewImg',
        previewNameId: 'lightLogoPreviewName',
        changeBtnId: 'changeLightLogoBtn',
        resetBtnId: 'resetLightLogoBtn',
        labelAr: 'الوضع الفاتح ☀️',
        fallbackSrc: ''
      }
    };

    function getResolvedHeroLogos(heroOverride) {
      let hero = heroOverride;
      if (!hero) {
        try {
          const saved = localStorage.getItem('preventech_cms_data');
          hero = saved ? (JSON.parse(saved)?.hero || {}) : {};
        } catch (e) {
          hero = {};
        }
      }
      const darkLogo = hero.img_dark || hero.img || 'logo.png';
      const lightLogo = hero.img_light || darkLogo || 'logo.png';
      return { dark: darkLogo, light: lightLogo };
    }

    function applyDashboardLogos(mode, heroOverride) {
      const currentMode = mode || document.documentElement.getAttribute('data-theme') || 'dark';
      const { dark, light } = getResolvedHeroLogos(heroOverride);
      const targetSrc = currentMode === 'light' ? light : dark;
      document.querySelectorAll('.sidebar-header img').forEach(img => {
        if (img.getAttribute('src') !== targetSrc) img.src = targetSrc;
      });
    }

    function updateHeroLogoPreview(mode, src, name) {
      const cfg = HERO_LOGO_SLOTS[mode];
      if (!cfg) return;
      const placeholder = document.getElementById(cfg.placeholderId);
      const previewBox = document.getElementById(cfg.previewBoxId);
      const previewImg = document.getElementById(cfg.previewImgId);
      const previewName = document.getElementById(cfg.previewNameId);

      if (src) {
        if (previewImg) previewImg.src = src;
        if (previewName) {
          previewName.textContent = name || (src.startsWith('data:') ? 'شعار مخصص' : src);
        }
        if (placeholder) placeholder.style.display = 'none';
        if (previewBox) previewBox.style.display = 'flex';
      } else {
        if (placeholder) placeholder.style.display = 'flex';
        if (previewBox) previewBox.style.display = 'none';
      }
    }

    function setupHeroLogoDropzone(mode) {
      const cfg = HERO_LOGO_SLOTS[mode];
      const dropzone = document.getElementById(cfg.dropzoneId);
      const fileInput = document.getElementById(cfg.inputId);
      const changeBtn = document.getElementById(cfg.changeBtnId);
      const resetBtn = document.getElementById(cfg.resetBtnId);
      if (!dropzone || !fileInput) return;

      function applyHeroLogoFile(file) {
        if (!file.type.startsWith('image/')) {
          showToast('خطأ في الملف', 'يرجى اختيار ملف صورة صالح (PNG, JPG, SVG, WEBP).', 'danger');
          return;
        }
        const reader = new FileReader();
        reader.onload = (evt) => {
          const base64Data = evt.target.result;
          if (!cmsData.hero) cmsData.hero = {};
          if (mode === 'dark') {
            cmsData.hero.img_dark = base64Data;
            cmsData.hero.img = base64Data;
          } else {
            cmsData.hero.img_light = base64Data;
          }
          updateHeroLogoPreview(mode, base64Data, file.name);
          applyDashboardLogos(null, cmsData.hero);
          saveCmsToStorage(false);
          fileInput.value = '';
          showToast('تم حفظ اللوجو 🖼️', `تم تثبيت لوجو ${cfg.labelAr} "${file.name}" وتحديث الموقع فوراً.`, 'success');
        };
        reader.readAsDataURL(file);
      }

      dropzone.addEventListener('click', (e) => {
        const isChange = changeBtn && (e.target === changeBtn || changeBtn.contains(e.target));
        const isReset = resetBtn && (e.target === resetBtn || resetBtn.contains(e.target));
        if (!isChange && !isReset) fileInput.click();
      });

      if (changeBtn) {
        changeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          fileInput.click();
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!cmsData.hero) cmsData.hero = {};
          if (mode === 'dark') {
            cmsData.hero.img_dark = 'logo.png';
            cmsData.hero.img = 'logo.png';
            updateHeroLogoPreview('dark', 'logo.png', 'logo.png');
          } else {
            cmsData.hero.img_light = '';
            updateHeroLogoPreview('light', '', '');
          }
          fileInput.value = '';
          applyDashboardLogos(null, cmsData.hero);
          saveCmsToStorage(false);
          showToast('تم تحديث اللوجو 🖼️', `تم إعادة ضبط لوجو ${cfg.labelAr}.`, 'info');
        });
      }

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--success)';
        dropzone.style.background = 'rgba(52, 211, 153, 0.08)';
      });

      dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--purple)';
        dropzone.style.background = 'var(--field-bg)';
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--purple)';
        dropzone.style.background = 'var(--field-bg)';
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          applyHeroLogoFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          applyHeroLogoFile(e.target.files[0]);
        }
      });
    }

    setupHeroLogoDropzone('dark');
    setupHeroLogoDropzone('light');

    function escapeHtmlAttr(val) {
      return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function compressImageToDataUrl(file, maxSize, callback) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const rawUrl = evt.target.result;
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSize || h > maxSize) {
            if (w >= h) {
              h = Math.round((h * maxSize) / w);
              w = maxSize;
            } else {
              w = Math.round((w * maxSize) / h);
              h = maxSize;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const isPng = file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/svg+xml';
          const out = isPng ? canvas.toDataURL('image/webp', 0.86) : canvas.toDataURL('image/jpeg', 0.84);
          callback(out && out.length < rawUrl.length ? out : rawUrl);
        };
        img.onerror = () => callback(rawUrl);
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    }

    function ensureCmsProjects() {
      if (!Array.isArray(cmsData.projects) || cmsData.projects.length === 0) {
        cmsData.projects = JSON.parse(JSON.stringify(defaultProjects));
      }
      if (cmsData.solutions && cmsData.projects[0] && cmsData.projects[0].id === 'moeentech') {
        if (cmsData.solutions.title_ar && !cmsData._projectsMigrated) cmsData.projects[0].title_ar = cmsData.solutions.title_ar;
        if (cmsData.solutions.title_en && !cmsData._projectsMigrated) cmsData.projects[0].title_en = cmsData.solutions.title_en;
        if (cmsData.solutions.desc_ar && !cmsData._projectsMigrated) cmsData.projects[0].desc_ar = cmsData.solutions.desc_ar;
        if (cmsData.solutions.desc_en && !cmsData._projectsMigrated) cmsData.projects[0].desc_en = cmsData.solutions.desc_en;
      }
    }

    const TRASH_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;

    function normalizeProjectFeatures(proj) {
      const ar = Array.isArray(proj.features_ar) ? proj.features_ar : [];
      const en = Array.isArray(proj.features_en) ? proj.features_en : [];
      const len = Math.max(ar.length, en.length);
      const nextAr = [];
      const nextEn = [];
      for (let i = 0; i < len; i++) {
        nextAr.push(ar[i] ?? '');
        nextEn.push(en[i] ?? '');
      }
      proj.features_ar = nextAr;
      proj.features_en = nextEn;
    }

    function renderProjectFeaturesEditor(projIndex) {
      const listEl = document.getElementById(`projFeaturesList_${projIndex}`);
      const countBadge = document.getElementById(`projFeaturesCount_${projIndex}`);
      const proj = cmsData.projects[projIndex];
      if (!listEl || !proj) return;

      normalizeProjectFeatures(proj);
      const len = proj.features_ar.length;
      if (countBadge) countBadge.textContent = len;

      if (len === 0) {
        listEl.innerHTML = `<div style="text-align:center; padding:14px; border-radius:12px; background:var(--card); border:1px dashed var(--line); font-size:.82rem; color:var(--ink-soft);"><span class="t-ar">لا توجد مميزات بعد — اضغط «+ إضافة ميزة» لإضافة ميزة جديدة</span><span class="t-en">No features yet — click "+ Add Feature" to add one</span></div>`;
        return;
      }

      listEl.innerHTML = proj.features_ar.map((arVal, fIdx) => `
        <div class="feature-row-editor">
          <input type="text" data-feat-proj="${projIndex}" data-feat-idx="${fIdx}" data-feat-lang="ar" value="${escapeHtmlAttr(arVal)}" placeholder="الميزة بالعربي (مثلاً: تحليل صور القدم بالذكاء الاصطناعي)">
          <input type="text" data-feat-proj="${projIndex}" data-feat-idx="${fIdx}" data-feat-lang="en" value="${escapeHtmlAttr(proj.features_en[fIdx] || '')}" placeholder="Feature in English (e.g. AI medical image analysis)">
          <button type="button" class="btn-trash-icon" data-feat-del-proj="${projIndex}" data-feat-del-idx="${fIdx}" title="حذف الميزة / Delete Feature" aria-label="Delete feature">${TRASH_SVG}</button>
        </div>
      `).join('');

      listEl.querySelectorAll('input[data-feat-proj]').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const pIdx = parseInt(e.target.getAttribute('data-feat-proj'), 10);
          const fIdx = parseInt(e.target.getAttribute('data-feat-idx'), 10);
          const lang = e.target.getAttribute('data-feat-lang');
          const targetProj = cmsData.projects[pIdx];
          if (!targetProj) return;
          if (lang === 'ar') targetProj.features_ar[fIdx] = e.target.value;
          else targetProj.features_en[fIdx] = e.target.value;
          cmsData._projectsMigrated = true;
        });
      });

      listEl.querySelectorAll('button[data-feat-del-proj]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pIdx = parseInt(btn.getAttribute('data-feat-del-proj'), 10);
          const fIdx = parseInt(btn.getAttribute('data-feat-del-idx'), 10);
          const targetProj = cmsData.projects[pIdx];
          if (!targetProj) return;
          targetProj.features_ar.splice(fIdx, 1);
          targetProj.features_en.splice(fIdx, 1);
          cmsData._projectsMigrated = true;
          renderProjectFeaturesEditor(pIdx);
        });
      });
    }

    function renderCmsProjectsList() {
      const container = document.getElementById('cmsProjectsList');
      if (!container) return;
      ensureCmsProjects();
      container.innerHTML = '';

      cmsData.projects.forEach((proj, index) => {
        const isCore = proj.id === 'moeentech' || proj.id === 'healora';
        const card = document.createElement('div');
        card.style.cssText = 'background:var(--field-bg); border:1px solid var(--line); border-radius:16px; padding:18px; display:flex; flex-direction:column; gap:14px;';

        const hasCustomImg = Boolean(proj.image && proj.image.length > 5);

        card.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; border-bottom:1px solid var(--line); padding-bottom:12px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="background:var(--grad); color:#fff; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-weight:800; font-size:.82rem;">${index + 1}</span>
              <b style="font-size:1rem; color:var(--ink);">${escapeHtmlAttr(proj.brand || 'New Project')}</b>
              ${isCore ? `<span style="font-size:.72rem; padding:3px 9px; border-radius:999px; background:var(--grad-soft); color:var(--purple-deep); font-weight:700;"><span class="t-ar">أساسي</span><span class="t-en">Core</span></span>` : `<span style="font-size:.72rem; padding:3px 9px; border-radius:999px; background:rgba(46,189,133,0.14); color:var(--success); font-weight:700;"><span class="t-ar">مضاف</span><span class="t-en">Custom</span></span>`}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <label style="cursor:pointer; padding:6px 12px; border-radius:10px; background:var(--card); border:1px solid var(--purple); color:var(--purple-deep); font-size:.8rem; font-weight:700;">
                <span class="t-ar">🖼️ تغيير صورة المشروع</span><span class="t-en">🖼️ Change Image</span>
                <input type="file" accept="image/*" data-proj-file="${index}" style="display:none;">
              </label>
              ${hasCustomImg ? `<button type="button" data-proj-reset-img="${index}" style="padding:6px 10px; border-radius:10px; background:rgba(255,176,32,0.12); color:var(--warning); border:1px solid rgba(255,176,32,0.3); font-size:.78rem; font-weight:700;"><span class="t-ar">إزالة الصورة</span><span class="t-en">Reset Image</span></button>` : ''}
              ${!isCore ? `<button type="button" data-proj-del="${index}" style="padding:6px 10px; border-radius:10px; background:rgba(255,82,82,0.12); color:var(--danger); border:1px solid rgba(255,82,82,0.3); font-size:.78rem; font-weight:700;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>` : ''}
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap; background:var(--card); padding:12px 14px; border-radius:12px; border:1px solid var(--line);">
            <div style="width:72px; height:52px; border-radius:10px; background:var(--field-bg); border:1px dashed var(--line); display:flex; align-items:center; justify-content:center; overflow:hidden; flex:none;">
              ${hasCustomImg ? `<img src="${escapeHtmlAttr(proj.image)}" alt="" style="max-width:100%; max-height:100%; object-fit:contain;">` : `<span style="font-size:.72rem; color:var(--ink-soft); text-align:center;">${isCore ? 'Default' : 'Logo'}</span>`}
            </div>
            <div style="flex:1; min-width:200px;">
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">اسم المشروع / المنتج (Brand)</span><span class="t-en">Project Brand Name</span></label>
              <input type="text" data-proj-idx="${index}" data-proj-field="brand" value="${escapeHtmlAttr(proj.brand)}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--field-bg); color:var(--ink); margin-top:4px;">
            </div>
          </div>

          <div class="grid-2-col">
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">الشارة الفرعية (عربي)</span><span class="t-en">Tagline (Arabic)</span></label>
              <input type="text" data-proj-idx="${index}" data-proj-field="tagline_ar" value="${escapeHtmlAttr(proj.tagline_ar)}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
            </div>
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">الشارة الفرعية (English)</span><span class="t-en">Tagline (English)</span></label>
              <input type="text" data-proj-idx="${index}" data-proj-field="tagline_en" value="${escapeHtmlAttr(proj.tagline_en)}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
            </div>
          </div>

          <div class="grid-2-col">
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">العنوان الرئيسي (عربي)</span><span class="t-en">Headline (Arabic)</span></label>
              <input type="text" data-proj-idx="${index}" data-proj-field="title_ar" value="${escapeHtmlAttr(proj.title_ar)}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
            </div>
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">العنوان الرئيسي (English)</span><span class="t-en">Headline (English)</span></label>
              <input type="text" data-proj-idx="${index}" data-proj-field="title_en" value="${escapeHtmlAttr(proj.title_en)}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
            </div>
          </div>

          <div class="grid-2-col">
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">وصف المشروع (عربي)</span><span class="t-en">Description (Arabic)</span></label>
              <textarea rows="3" data-proj-idx="${index}" data-proj-field="desc_ar" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px; resize:vertical;">${escapeHtmlAttr(proj.desc_ar)}</textarea>
            </div>
            <div>
              <label style="font-size:.78rem; font-weight:700; color:var(--ink-soft);"><span class="t-ar">وصف المشروع (English)</span><span class="t-en">Description (English)</span></label>
              <textarea rows="3" data-proj-idx="${index}" data-proj-field="desc_en" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px; resize:vertical;">${escapeHtmlAttr(proj.desc_en)}</textarea>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:10px; padding-top:6px; border-top:1px solid var(--line);">
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <label style="font-size:.82rem; font-weight:700; color:var(--ink);">
                  ✨ <span class="t-ar">مميزات المشروع</span><span class="t-en">Project Features</span>
                </label>
                <span id="projFeaturesCount_${index}" style="font-size:.74rem; font-weight:800; padding:2px 9px; border-radius:999px; background:var(--grad-soft); color:var(--purple-deep);">0</span>
              </div>
              <button type="button" data-proj-add-feat="${index}" class="btn-action" style="padding:6px 14px; font-size:.78rem; font-weight:700; border-radius:10px; background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple);">
                <span class="t-ar">+ إضافة ميزة</span><span class="t-en">+ Add Feature</span>
              </button>
            </div>
            <div id="projFeaturesList_${index}" style="display:flex; flex-direction:column; gap:8px;"></div>
          </div>
        `;
        container.appendChild(card);
        renderProjectFeaturesEditor(index);
      });

      container.querySelectorAll('[data-proj-add-feat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pIdx = parseInt(btn.getAttribute('data-proj-add-feat'), 10);
          const targetProj = cmsData.projects[pIdx];
          if (!targetProj) return;
          normalizeProjectFeatures(targetProj);
          targetProj.features_ar.push('');
          targetProj.features_en.push('');
          cmsData._projectsMigrated = true;
          renderProjectFeaturesEditor(pIdx);
          const listEl = document.getElementById(`projFeaturesList_${pIdx}`);
          const lastInput = listEl?.lastElementChild?.querySelector('input[data-feat-lang="ar"]');
          if (lastInput) lastInput.focus();
        });
      });

      container.querySelectorAll('[data-proj-idx]').forEach(el => {
        el.addEventListener('input', (e) => {
          const idx = parseInt(e.target.getAttribute('data-proj-idx'), 10);
          const field = e.target.getAttribute('data-proj-field');
          if (!cmsData.projects[idx]) return;
          cmsData.projects[idx][field] = e.target.value;
          cmsData._projectsMigrated = true;
        });
      });

      container.querySelectorAll('[data-proj-file]').forEach(input => {
        input.addEventListener('change', (e) => {
          const idx = parseInt(e.target.getAttribute('data-proj-file'), 10);
          const file = e.target.files && e.target.files[0];
          if (!file || !cmsData.projects[idx]) return;
          if (!file.type.startsWith('image/')) {
            showToast('خطأ في الملف', 'يرجى اختيار صورة صالحة (PNG, JPG, WEBP).', 'danger');
            return;
          }
          compressImageToDataUrl(file, 700, (compressed) => {
            cmsData.projects[idx].image = compressed;
            cmsData._projectsMigrated = true;
            renderCmsProjectsList();
            saveCmsToStorage(false);
            showToast('تم تحديث صورة المشروع 🖼️', `تم حفظ صورة "${cmsData.projects[idx].brand}" ونشرها على الموقع فوراً.`, 'success');
          });
        });
      });

      container.querySelectorAll('[data-proj-reset-img]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-proj-reset-img'), 10);
          if (!cmsData.projects[idx]) return;
          cmsData.projects[idx].image = '';
          cmsData._projectsMigrated = true;
          renderCmsProjectsList();
          saveCmsToStorage(false);
          showToast('تمت استعادة الصورة', 'تمت إزالة الصورة المخصصة بنجاح.', 'info');
        });
      });

      container.querySelectorAll('[data-proj-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-proj-del'), 10);
          const proj = cmsData.projects[idx];
          if (!proj) return;
          const isAr = document.body.classList.contains('lang-ar');
          showConfirm(
            isAr ? 'حذف المشروع' : 'Delete Project',
            isAr ? `هل أنت متأكد من حذف مشروع "${proj.brand}"؟` : `Are you sure you want to delete "${proj.brand}"?`,
            () => {
              cmsData.projects.splice(idx, 1);
              cmsData._projectsMigrated = true;
              renderCmsProjectsList();
              saveCmsToStorage(false);
              showToast(isAr ? 'تم حذف المشروع 🗑️' : 'Project Deleted 🗑️', proj.brand, 'info');
            }
          );
        });
      });
    }

    // ---- Add New Project Modal Form Handler ----
    const addCmsProjectBtn = document.getElementById('addCmsProjectBtn');
    const addProjectModal = document.getElementById('addProjectModal');
    const closeAddProjectModal = document.getElementById('closeAddProjectModal');
    const cancelAddProjectBtn = document.getElementById('cancelAddProjectBtn');
    const addProjectForm = document.getElementById('addProjectForm');
    const newProjImageInput = document.getElementById('newProjImageInput');
    const newProjImgPreview = document.getElementById('newProjImgPreview');
    const newProjImgPlaceholder = document.getElementById('newProjImgPlaceholder');
    const clearNewProjImgBtn = document.getElementById('clearNewProjImgBtn');
    const newProjFeaturesList = document.getElementById('newProjFeaturesList');
    const addNewProjFeatureBtn = document.getElementById('addNewProjFeatureBtn');
    let pendingNewProjectImg = '';
    let pendingNewProjectFeatures = [{ ar: '', en: '' }];

    function renderNewProjectFeaturesModalList() {
      if (!newProjFeaturesList) return;
      if (pendingNewProjectFeatures.length === 0) {
        newProjFeaturesList.innerHTML = `<div style="text-align:center; padding:12px; border-radius:12px; background:var(--field-bg); border:1px dashed var(--line); font-size:.82rem; color:var(--ink-soft);"><span class="t-ar">لا توجد مميزات — اضغط «+ إضافة ميزة»</span><span class="t-en">No features — click "+ Add Feature"</span></div>`;
        return;
      }
      newProjFeaturesList.innerHTML = pendingNewProjectFeatures.map((f, idx) => `
        <div class="feature-row-editor" style="background:var(--field-bg);">
          <input type="text" data-new-feat-idx="${idx}" data-new-feat-lang="ar" value="${escapeHtmlAttr(f.ar)}" placeholder="الميزة بالعربي" style="background:var(--card);">
          <input type="text" data-new-feat-idx="${idx}" data-new-feat-lang="en" value="${escapeHtmlAttr(f.en)}" placeholder="Feature in English" style="background:var(--card);">
          <button type="button" class="btn-trash-icon" data-new-feat-del="${idx}" title="حذف الميزة / Delete Feature" aria-label="Delete feature">${TRASH_SVG}</button>
        </div>
      `).join('');

      newProjFeaturesList.querySelectorAll('input[data-new-feat-idx]').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const i = parseInt(e.target.getAttribute('data-new-feat-idx'), 10);
          const lang = e.target.getAttribute('data-new-feat-lang');
          if (pendingNewProjectFeatures[i]) pendingNewProjectFeatures[i][lang] = e.target.value;
        });
      });

      newProjFeaturesList.querySelectorAll('button[data-new-feat-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.getAttribute('data-new-feat-del'), 10);
          pendingNewProjectFeatures.splice(i, 1);
          renderNewProjectFeaturesModalList();
        });
      });
    }

    if (addNewProjFeatureBtn) {
      addNewProjFeatureBtn.addEventListener('click', () => {
        pendingNewProjectFeatures.push({ ar: '', en: '' });
        renderNewProjectFeaturesModalList();
        const lastInp = newProjFeaturesList?.lastElementChild?.querySelector('input[data-new-feat-lang="ar"]');
        if (lastInp) lastInp.focus();
      });
    }

    function resetNewProjectModal() {
      pendingNewProjectImg = '';
      pendingNewProjectFeatures = [{ ar: '', en: '' }];
      if (addProjectForm) addProjectForm.reset();
      if (newProjImgPreview) {
        newProjImgPreview.src = '';
        newProjImgPreview.style.display = 'none';
      }
      if (newProjImgPlaceholder) newProjImgPlaceholder.style.display = 'inline';
      if (clearNewProjImgBtn) clearNewProjImgBtn.style.display = 'none';
      renderNewProjectFeaturesModalList();
    }

    function openNewProjectModal() {
      resetNewProjectModal();
      if (addProjectModal) {
        addProjectModal.classList.add('open');
        addProjectModal.style.display = 'flex';
      }
    }

    function hideNewProjectModal() {
      if (addProjectModal) {
        addProjectModal.classList.remove('open');
        addProjectModal.style.display = 'none';
      }
    }

    if (addCmsProjectBtn) addCmsProjectBtn.addEventListener('click', openNewProjectModal);
    if (closeAddProjectModal) closeAddProjectModal.addEventListener('click', hideNewProjectModal);
    if (cancelAddProjectBtn) cancelAddProjectBtn.addEventListener('click', hideNewProjectModal);
    if (addProjectModal) {
      addProjectModal.addEventListener('click', (e) => {
        if (e.target === addProjectModal) hideNewProjectModal();
      });
    }

    if (newProjImageInput) {
      newProjImageInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          showToast('خطأ في الملف', 'يرجى اختيار صورة صالحة (PNG, JPG, WEBP).', 'danger');
          return;
        }
        compressImageToDataUrl(file, 700, (compressed) => {
          pendingNewProjectImg = compressed;
          if (newProjImgPreview) {
            newProjImgPreview.src = compressed;
            newProjImgPreview.style.display = 'block';
          }
          if (newProjImgPlaceholder) newProjImgPlaceholder.style.display = 'none';
          if (clearNewProjImgBtn) clearNewProjImgBtn.style.display = 'inline-block';
        });
      });
    }

    if (clearNewProjImgBtn) {
      clearNewProjImgBtn.addEventListener('click', () => {
        pendingNewProjectImg = '';
        if (newProjImageInput) newProjImageInput.value = '';
        if (newProjImgPreview) {
          newProjImgPreview.src = '';
          newProjImgPreview.style.display = 'none';
        }
        if (newProjImgPlaceholder) newProjImgPlaceholder.style.display = 'inline';
        clearNewProjImgBtn.style.display = 'none';
      });
    }

    if (addProjectForm) {
      addProjectForm.addEventListener('submit', () => {
        const isAr = document.body.classList.contains('lang-ar');
        const brand = (document.getElementById('newProjBrand')?.value || '').trim();
        const taglineAr = (document.getElementById('newProjTaglineAr')?.value || '').trim();
        const taglineEn = (document.getElementById('newProjTaglineEn')?.value || '').trim();
        const titleAr = (document.getElementById('newProjTitleAr')?.value || '').trim();
        const titleEn = (document.getElementById('newProjTitleEn')?.value || '').trim();
        const descAr = (document.getElementById('newProjDescAr')?.value || '').trim();
        const descEn = (document.getElementById('newProjDescEn')?.value || '').trim();

        if (!brand || (!titleAr && !titleEn) || (!descAr && !descEn)) {
          showToast(
            isAr ? 'بيانات ناقصة' : 'Missing Fields',
            isAr ? 'يرجى كتابة اسم المشروع والعنوان والوصف على الأقل.' : 'Please enter project brand, title, and description.',
            'warning'
          );
          return;
        }

        ensureCmsProjects();
        const cleanedFeatures = pendingNewProjectFeatures
          .map(f => ({ ar: (f.ar || '').trim(), en: (f.en || '').trim() }))
          .filter(f => f.ar || f.en);
        const featuresAr = cleanedFeatures.map(f => f.ar || f.en);
        const featuresEn = cleanedFeatures.map(f => f.en || f.ar);

        cmsData.projects.push({
          id: 'proj-' + Date.now(),
          brand: brand,
          tagline_ar: taglineAr || taglineEn || 'مشروع تقني صحي',
          tagline_en: taglineEn || taglineAr || 'Healthcare Tech Solution',
          title_ar: titleAr || titleEn,
          title_en: titleEn || titleAr,
          desc_ar: descAr || descEn,
          desc_en: descEn || descAr,
          features_ar: featuresAr.length ? featuresAr : featuresEn,
          features_en: featuresEn.length ? featuresEn : featuresAr,
          image: pendingNewProjectImg
        });
        cmsData._projectsMigrated = true;

        renderCmsProjectsList();
        saveCmsToStorage(false);
        hideNewProjectModal();

        const container = document.getElementById('cmsProjectsList');
        if (container && container.lastElementChild) {
          container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        showToast(
          isAr ? 'تمت إضافة المشروع بنجاح 🚀' : 'Project Added Live 🚀',
          isAr ? `تم حفظ "${brand}" ونشره في قسم مشاريعنا بالموقع!` : `"${brand}" saved and published live under Our Projects!`,
          'success'
        );
      });
    }

    function renderWhyItemsInputs() {
      const container = document.getElementById('cms_why_items_container');
      if (!container) return;
      container.innerHTML = '';

      cmsData.why_items.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'grid-2-col';
        row.style.background = 'var(--field-bg)';
        row.style.padding = '14px';
        row.style.borderRadius = '14px';
        row.style.border = '1px solid var(--line)';

        row.innerHTML = `
        <div>
          <label style="font-size:.8rem; font-weight:700; color:var(--purple-deep);">العنصر ${item.num || (index + 1)} (العنوان العربي)</label>
          <input type="text" data-why-idx="${index}" data-why-lang="ar" value="${item.ar}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
        </div>
        <div>
          <label style="font-size:.8rem; font-weight:700; color:var(--purple-deep);">Item ${item.num || (index + 1)} (English Title)</label>
          <input type="text" data-why-idx="${index}" data-why-lang="en" value="${item.en}" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink); margin-top:4px;">
        </div>
      `;
        container.appendChild(row);
      });

      container.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => {
          const idx = parseInt(e.target.getAttribute('data-why-idx'), 10);
          const lang = e.target.getAttribute('data-why-lang');
          if (cmsData.why_items[idx]) {
            cmsData.why_items[idx][lang] = e.target.value;
          }
        });
      });
    }

    function populateCmsForm() {
      if (!cmsData.hero) cmsData.hero = {};
      if (cmsData.hero) {
        if (document.getElementById('cms_hero_title_ar')) document.getElementById('cms_hero_title_ar').value = cmsData.hero.title_ar || '';
        if (document.getElementById('cms_hero_title_en')) document.getElementById('cms_hero_title_en').value = cmsData.hero.title_en || '';
        if (document.getElementById('cms_hero_desc_ar')) document.getElementById('cms_hero_desc_ar').value = cmsData.hero.desc_ar || '';
        if (document.getElementById('cms_hero_desc_en')) document.getElementById('cms_hero_desc_en').value = cmsData.hero.desc_en || '';
        const darkLogo = cmsData.hero.img_dark || cmsData.hero.img || 'logo.png';
        const lightLogo = cmsData.hero.img_light || '';
        updateHeroLogoPreview('dark', darkLogo, darkLogo.startsWith('data:') ? 'شعار الوضع الداكن' : darkLogo);
        updateHeroLogoPreview('light', lightLogo, lightLogo ? (lightLogo.startsWith('data:') ? 'شعار الوضع الفاتح' : lightLogo) : '');
        applyDashboardLogos(null, cmsData.hero);
      }

      if (cmsData.about) {
        if (document.getElementById('cms_about_title_ar')) document.getElementById('cms_about_title_ar').value = cmsData.about.title_ar || '';
        if (document.getElementById('cms_about_title_en')) document.getElementById('cms_about_title_en').value = cmsData.about.title_en || '';
        if (document.getElementById('cms_about_p1_ar')) document.getElementById('cms_about_p1_ar').value = cmsData.about.p1_ar || '';
        if (document.getElementById('cms_about_p1_en')) document.getElementById('cms_about_p1_en').value = cmsData.about.p1_en || '';
      }

      ensureCmsProjects();
      renderCmsProjectsList();

      if (cmsData.tech) {
        if (document.getElementById('cms_tech_title_ar')) document.getElementById('cms_tech_title_ar').value = cmsData.tech.title_ar || '';
        if (document.getElementById('cms_tech_title_en')) document.getElementById('cms_tech_title_en').value = cmsData.tech.title_en || '';
      }

      if (cmsData.process) {
        if (document.getElementById('cms_process_title_ar')) document.getElementById('cms_process_title_ar').value = cmsData.process.title_ar || '';
        if (document.getElementById('cms_process_title_en')) document.getElementById('cms_process_title_en').value = cmsData.process.title_en || '';
      }

      if (cmsData.contact) {
        if (document.getElementById('cms_contact_email')) document.getElementById('cms_contact_email').value = cmsData.contact.email || '';
        if (document.getElementById('cms_contact_phone')) document.getElementById('cms_contact_phone').value = cmsData.contact.phone || '';
        if (document.getElementById('cms_contact_location')) document.getElementById('cms_contact_location').value = cmsData.contact.location || '';
      }

      if (cmsData.social) {
        if (document.getElementById('cms_social_twitter')) document.getElementById('cms_social_twitter').value = cmsData.social.twitter || '';
        if (document.getElementById('cms_social_instagram')) document.getElementById('cms_social_instagram').value = cmsData.social.instagram || '';
        if (document.getElementById('cms_social_linkedin')) document.getElementById('cms_social_linkedin').value = cmsData.social.linkedin || '';
      }

      if (cmsData.consultation) {
        const c = cmsData.consultation;
        const setV = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.value = v; };
        setV('cms_consult_title_ar', c.title_ar || 'احجز استشارة');
        setV('cms_consult_title_en', c.title_en || 'Book a Consultation');
        setV('cms_consult_desc_ar', c.desc_ar || '');
        setV('cms_consult_desc_en', c.desc_en || '');
        setV('cms_consult_btn_ar', c.btn_ar || 'احجز اجتماعاً • Schedule a Meeting');
        setV('cms_consult_btn_en', c.btn_en || 'Schedule a Meeting');
        setV('cms_consult_calendly_url', c.calendly_url || 'https://calendly.com/');
        setV('cms_consult_email', c.email || 'alanoud.khouj@preventech.solutions');
      }

      if (cmsData.visibility) {
        if (document.getElementById('sec_toggle_hero')) document.getElementById('sec_toggle_hero').checked = cmsData.visibility.hero !== false;
        if (document.getElementById('sec_toggle_about')) document.getElementById('sec_toggle_about').checked = cmsData.visibility.about !== false;
        if (document.getElementById('sec_toggle_solutions')) document.getElementById('sec_toggle_solutions').checked = cmsData.visibility.solutions !== false;
        if (document.getElementById('sec_toggle_why')) document.getElementById('sec_toggle_why').checked = cmsData.visibility.why !== false;
        if (document.getElementById('sec_toggle_tech')) document.getElementById('sec_toggle_tech').checked = cmsData.visibility.tech !== false;
        if (document.getElementById('sec_toggle_process')) document.getElementById('sec_toggle_process').checked = cmsData.visibility.process !== false;
        if (document.getElementById('sec_toggle_booking')) document.getElementById('sec_toggle_booking').checked = cmsData.visibility.booking !== false;
        if (document.getElementById('sec_toggle_contact')) document.getElementById('sec_toggle_contact').checked = cmsData.visibility.contact !== false;
      }

      if (cmsData.achievements) {
        if (document.getElementById('cms_achieve_title_ar')) document.getElementById('cms_achieve_title_ar').value = cmsData.achievements.title_ar || '';
        if (document.getElementById('cms_achieve_title_en')) document.getElementById('cms_achieve_title_en').value = cmsData.achievements.title_en || '';
        if (document.getElementById('cms_achieve_desc_ar')) document.getElementById('cms_achieve_desc_ar').value = cmsData.achievements.desc_ar || '';
        if (document.getElementById('cms_achieve_desc_en')) document.getElementById('cms_achieve_desc_en').value = cmsData.achievements.desc_en || '';

        if (Array.isArray(cmsData.achievements.pills)) {
          cmsData.achievements.pills.forEach((p, i) => {
            const idx = i + 1;
            if (document.getElementById(`cms_achieve_pill${idx}_icon`)) document.getElementById(`cms_achieve_pill${idx}_icon`).value = p.icon || '';
            if (document.getElementById(`cms_achieve_pill${idx}_title_ar`)) document.getElementById(`cms_achieve_pill${idx}_title_ar`).value = p.title_ar || '';
            if (document.getElementById(`cms_achieve_pill${idx}_title_en`)) document.getElementById(`cms_achieve_pill${idx}_title_en`).value = p.title_en || '';
            if (document.getElementById(`cms_achieve_pill${idx}_desc_ar`)) document.getElementById(`cms_achieve_pill${idx}_desc_ar`).value = p.desc_ar || '';
            if (document.getElementById(`cms_achieve_pill${idx}_desc_en`)) document.getElementById(`cms_achieve_pill${idx}_desc_en`).value = p.desc_en || '';
          });
        }

        if (Array.isArray(cmsData.achievements.gallery)) {
          cmsData.achievements.gallery.forEach((src, idx) => {
            updateAchieveGalleryPreview(idx, src);
          });
        }
      }

      renderWhyItemsInputs();
    }

    function updateAchieveGalleryPreview(slotIdx, src) {
      const imgPreview = document.getElementById(`achieveImgPreview${slotIdx}`);
      const placeholder = document.getElementById(`achieveImgPlaceholder${slotIdx}`);
      const overlay = document.getElementById(`achieveImgOverlay${slotIdx}`);
      if (!imgPreview) return;

      if (src && src.length > 5) {
        imgPreview.src = src;
        imgPreview.style.display = 'block';
        if (placeholder) placeholder.style.display = 'none';
        if (overlay) overlay.style.display = 'flex';
      } else {
        imgPreview.src = '';
        imgPreview.style.display = 'none';
        if (placeholder) placeholder.style.display = 'flex';
        if (overlay) overlay.style.display = 'none';
      }
    }

    // Attach File Upload Event Listeners for 5 Gallery Slots
    for (let slot = 0; slot < 5; slot++) {
      const fileInp = document.getElementById(`achieveFile${slot}`);
      if (fileInp) {
        fileInp.addEventListener('change', (e) => {
          if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!file.type.startsWith('image/')) {
              showToast('خطأ في الملف', 'يرجى اختيار صورة صالحة.', 'danger');
              return;
            }
            const reader = new FileReader();
            reader.onload = (evt) => {
              const base64 = evt.target.result;
              if (!cmsData.achievements) cmsData.achievements = {};
              if (!Array.isArray(cmsData.achievements.gallery)) cmsData.achievements.gallery = ['', '', '', '', ''];
              cmsData.achievements.gallery[slot] = base64;
              updateAchieveGalleryPreview(slot, base64);
              saveCmsToStorage(false);
              fileInp.value = '';
              showToast('تم تثبيت الصورة 🖼️', `تم رفع صورة المعرض (${slot + 1}) وحفظها بنجاح!`, 'success');
            };
            reader.readAsDataURL(file);
          }
        });
      }
    }

    window.removeAchieveGalleryImg = function(slotIdx) {
      if (!cmsData.achievements) cmsData.achievements = {};
      if (!Array.isArray(cmsData.achievements.gallery)) cmsData.achievements.gallery = ['', '', '', '', ''];
      cmsData.achievements.gallery[slotIdx] = '';
      const fileInp = document.getElementById(`achieveFile${slotIdx}`);
      if (fileInp) fileInp.value = '';
      updateAchieveGalleryPreview(slotIdx, '');
      saveCmsToStorage(false);
      showToast('تم حذف الصورة 🗑️', `تم إزالة الصورة (${slotIdx + 1}) وحفظ التعديل.`, 'info');
    };

    function readFormToCmsData() {
      const prevHero = cmsData.hero || {};
      const darkLogo = prevHero.img_dark || prevHero.img || 'logo.png';
      cmsData.hero = {
        title_ar: document.getElementById('cms_hero_title_ar') ? document.getElementById('cms_hero_title_ar').value.trim() : '',
        title_en: document.getElementById('cms_hero_title_en') ? document.getElementById('cms_hero_title_en').value.trim() : '',
        desc_ar: document.getElementById('cms_hero_desc_ar') ? document.getElementById('cms_hero_desc_ar').value.trim() : '',
        desc_en: document.getElementById('cms_hero_desc_en') ? document.getElementById('cms_hero_desc_en').value.trim() : '',
        img: darkLogo,
        img_dark: darkLogo,
        img_light: prevHero.img_light || ''
      };

      cmsData.about = {
        title_ar: document.getElementById('cms_about_title_ar') ? document.getElementById('cms_about_title_ar').value.trim() : '',
        title_en: document.getElementById('cms_about_title_en') ? document.getElementById('cms_about_title_en').value.trim() : '',
        p1_ar: document.getElementById('cms_about_p1_ar') ? document.getElementById('cms_about_p1_ar').value.trim() : '',
        p1_en: document.getElementById('cms_about_p1_en') ? document.getElementById('cms_about_p1_en').value.trim() : ''
      };

      ensureCmsProjects();
      cmsData.projects.forEach(p => {
        normalizeProjectFeatures(p);
        const cleanedAr = [];
        const cleanedEn = [];
        for (let i = 0; i < p.features_ar.length; i++) {
          const ar = (p.features_ar[i] || '').trim();
          const en = (p.features_en[i] || '').trim();
          if (ar || en) {
            cleanedAr.push(ar || en);
            cleanedEn.push(en || ar);
          }
        }
        p.features_ar = cleanedAr;
        p.features_en = cleanedEn;
      });
      cmsData._projectsMigrated = true;
      const firstProj = cmsData.projects[0] || {};
      cmsData.solutions = {
        title_ar: firstProj.title_ar || '',
        title_en: firstProj.title_en || '',
        desc_ar: firstProj.desc_ar || '',
        desc_en: firstProj.desc_en || ''
      };

      cmsData.tech = {
        title_ar: document.getElementById('cms_tech_title_ar') ? document.getElementById('cms_tech_title_ar').value.trim() : '',
        title_en: document.getElementById('cms_tech_title_en') ? document.getElementById('cms_tech_title_en').value.trim() : ''
      };

      cmsData.process = {
        title_ar: document.getElementById('cms_process_title_ar') ? document.getElementById('cms_process_title_ar').value.trim() : '',
        title_en: document.getElementById('cms_process_title_en') ? document.getElementById('cms_process_title_en').value.trim() : ''
      };

      cmsData.achievements = {
        title_ar: document.getElementById('cms_achieve_title_ar') ? document.getElementById('cms_achieve_title_ar').value.trim() : '',
        title_en: document.getElementById('cms_achieve_title_en') ? document.getElementById('cms_achieve_title_en').value.trim() : '',
        desc_ar: document.getElementById('cms_achieve_desc_ar') ? document.getElementById('cms_achieve_desc_ar').value.trim() : '',
        desc_en: document.getElementById('cms_achieve_desc_en') ? document.getElementById('cms_achieve_desc_en').value.trim() : '',
        pills: [
          {
            icon: document.getElementById('cms_achieve_pill1_icon') ? document.getElementById('cms_achieve_pill1_icon').value.trim() : '🏛️',
            title_ar: document.getElementById('cms_achieve_pill1_title_ar') ? document.getElementById('cms_achieve_pill1_title_ar').value.trim() : '',
            title_en: document.getElementById('cms_achieve_pill1_title_en') ? document.getElementById('cms_achieve_pill1_title_en').value.trim() : '',
            desc_ar: document.getElementById('cms_achieve_pill1_desc_ar') ? document.getElementById('cms_achieve_pill1_desc_ar').value.trim() : '',
            desc_en: document.getElementById('cms_achieve_pill1_desc_en') ? document.getElementById('cms_achieve_pill1_desc_en').value.trim() : ''
          },
          {
            icon: document.getElementById('cms_achieve_pill2_icon') ? document.getElementById('cms_achieve_pill2_icon').value.trim() : '🗓️',
            title_ar: document.getElementById('cms_achieve_pill2_title_ar') ? document.getElementById('cms_achieve_pill2_title_ar').value.trim() : '',
            title_en: document.getElementById('cms_achieve_pill2_title_en') ? document.getElementById('cms_achieve_pill2_title_en').value.trim() : '',
            desc_ar: document.getElementById('cms_achieve_pill2_desc_ar') ? document.getElementById('cms_achieve_pill2_desc_ar').value.trim() : '',
            desc_en: document.getElementById('cms_achieve_pill2_desc_en') ? document.getElementById('cms_achieve_pill2_desc_en').value.trim() : ''
          },
          {
            icon: document.getElementById('cms_achieve_pill3_icon') ? document.getElementById('cms_achieve_pill3_icon').value.trim() : '🤝',
            title_ar: document.getElementById('cms_achieve_pill3_title_ar') ? document.getElementById('cms_achieve_pill3_title_ar').value.trim() : '',
            title_en: document.getElementById('cms_achieve_pill3_title_en') ? document.getElementById('cms_achieve_pill3_title_en').value.trim() : '',
            desc_ar: document.getElementById('cms_achieve_pill3_desc_ar') ? document.getElementById('cms_achieve_pill3_desc_ar').value.trim() : '',
            desc_en: document.getElementById('cms_achieve_pill3_desc_en') ? document.getElementById('cms_achieve_pill3_desc_en').value.trim() : ''
          },
          {
            icon: document.getElementById('cms_achieve_pill4_icon') ? document.getElementById('cms_achieve_pill4_icon').value.trim() : '🏆',
            title_ar: document.getElementById('cms_achieve_pill4_title_ar') ? document.getElementById('cms_achieve_pill4_title_ar').value.trim() : '',
            title_en: document.getElementById('cms_achieve_pill4_title_en') ? document.getElementById('cms_achieve_pill4_title_en').value.trim() : '',
            desc_ar: document.getElementById('cms_achieve_pill4_desc_ar') ? document.getElementById('cms_achieve_pill4_desc_ar').value.trim() : '',
            desc_en: document.getElementById('cms_achieve_pill4_desc_en') ? document.getElementById('cms_achieve_pill4_desc_en').value.trim() : ''
          }
        ],
        gallery: (cmsData.achievements && Array.isArray(cmsData.achievements.gallery)) ? cmsData.achievements.gallery : ['', '', '', '', '']
      };

      cmsData.contact = {
        email: document.getElementById('cms_contact_email') ? document.getElementById('cms_contact_email').value.trim() : '',
        phone: document.getElementById('cms_contact_phone') ? document.getElementById('cms_contact_phone').value.trim() : '',
        location: document.getElementById('cms_contact_location') ? document.getElementById('cms_contact_location').value.trim() : ''
      };

      cmsData.social = {
        twitter: document.getElementById('cms_social_twitter') ? document.getElementById('cms_social_twitter').value.trim() : '',
        instagram: document.getElementById('cms_social_instagram') ? document.getElementById('cms_social_instagram').value.trim() : '',
        linkedin: document.getElementById('cms_social_linkedin') ? document.getElementById('cms_social_linkedin').value.trim() : ''
      };

      cmsData.consultation = {
        title_ar: document.getElementById('cms_consult_title_ar') ? document.getElementById('cms_consult_title_ar').value.trim() : 'احجز استشارة',
        title_en: document.getElementById('cms_consult_title_en') ? document.getElementById('cms_consult_title_en').value.trim() : 'Book a Consultation',
        desc_ar: document.getElementById('cms_consult_desc_ar') ? document.getElementById('cms_consult_desc_ar').value.trim() : '',
        desc_en: document.getElementById('cms_consult_desc_en') ? document.getElementById('cms_consult_desc_en').value.trim() : '',
        btn_ar: document.getElementById('cms_consult_btn_ar') ? document.getElementById('cms_consult_btn_ar').value.trim() : 'احجز اجتماعاً • Schedule a Meeting',
        btn_en: document.getElementById('cms_consult_btn_en') ? document.getElementById('cms_consult_btn_en').value.trim() : 'Schedule a Meeting',
        calendly_url: document.getElementById('cms_consult_calendly_url') ? document.getElementById('cms_consult_calendly_url').value.trim() : 'https://calendly.com/',
        email: document.getElementById('cms_consult_email') ? document.getElementById('cms_consult_email').value.trim() : 'alanoud.khouj@preventech.solutions'
      };

      cmsData.visibility = {
        hero: document.getElementById('sec_toggle_hero') ? document.getElementById('sec_toggle_hero').checked : true,
        about: document.getElementById('sec_toggle_about') ? document.getElementById('sec_toggle_about').checked : true,
        solutions: document.getElementById('sec_toggle_solutions') ? document.getElementById('sec_toggle_solutions').checked : true,
        why: document.getElementById('sec_toggle_why') ? document.getElementById('sec_toggle_why').checked : true,
        tech: document.getElementById('sec_toggle_tech') ? document.getElementById('sec_toggle_tech').checked : true,
        process: document.getElementById('sec_toggle_process') ? document.getElementById('sec_toggle_process').checked : true,
        booking: document.getElementById('sec_toggle_booking') ? document.getElementById('sec_toggle_booking').checked : true,
        training: document.getElementById('sec_toggle_training') ? document.getElementById('sec_toggle_training').checked : true,
        testimonials: document.getElementById('sec_toggle_testimonials') ? document.getElementById('sec_toggle_testimonials').checked : true,
        contact: document.getElementById('sec_toggle_contact') ? document.getElementById('sec_toggle_contact').checked : true
      };
    }

    function saveCmsToStorage(notify = true) {
      readFormToCmsData();
      try {
        localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(cmsData));
      } catch (e) {
        console.error('Storage save error:', e);
      }

      // Save Booking Days Checkboxes
      const selectedDays = [];
      document.querySelectorAll('.cms-day-cb:checked').forEach(cb => {
        selectedDays.push(parseInt(cb.value, 10));
      });
      const avail = getBookingAvailability();
      avail.days = selectedDays;
      localStorage.setItem('preventech_booking_availability', JSON.stringify(avail));
      
      // Dispatch storage event for instant live sync
      window.dispatchEvent(new Event('storage'));

      if (notify) {
        const isAr = document.body.classList.contains('lang-ar');
        showToast(
          isAr ? 'تم تحديث المحتوى والإعدادات 🚀' : 'Website Updated Live 🚀',
          isAr ? 'تم حفظ التعديلات وإعدادات الحجز ونشرها فوراً على الموقع!' : 'Website text, images, and booking availability updated live!',
          'success'
        );
      }
    }

    function loadCmsFromStorage() {
      try {
        const saved = localStorage.getItem(CMS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          cmsData = Object.assign({}, cmsData, parsed);
        }
      } catch (e) { }
      populateCmsForm();
    }

    const saveCmsBtn = document.getElementById('saveCmsBtn');
    if (saveCmsBtn) {
      saveCmsBtn.addEventListener('click', () => saveCmsToStorage(true));
    }

    const resetCmsBtn = document.getElementById('resetCmsBtn');
    if (resetCmsBtn) {
      resetCmsBtn.addEventListener('click', () => {
        const isAr = document.body.classList.contains('lang-ar');
        showConfirm(
          isAr ? 'استعادة النصوص الأصلية' : 'Reset Content',
          isAr ? 'هل أنت تأكد من استعادة النصوص الافتراضية للموقع؟' : 'Are you sure you want to reset all content to default?',
          () => {
            localStorage.removeItem(CMS_STORAGE_KEY);
            cmsData.projects = JSON.parse(JSON.stringify(defaultProjects));
            cmsData.why_items = JSON.parse(JSON.stringify(defaultWhyItems));
            delete cmsData._projectsMigrated;
            loadCmsFromStorage();
            window.dispatchEvent(new Event('storage'));
            showToast(isAr ? 'تمت استعادة المحتوى' : 'Reset Complete', isAr ? 'تمت استعادة نصوص الموقع الأصلية بنجاح.' : 'Content reset to default.', 'info');
          }
        );
      });
    }

    // ================= LIVE WEBSITE BOOKINGS & LEADS (100% REAL DATA) =================
    function updateTotalRequestsCard() {
      const totalRequestsEl = document.getElementById('dashTotalRequests');
      if (!totalRequestsEl) return;
      const total = getStoredArray('preventech_bookings').length + getStoredArray('preventech_leads').length;
      totalRequestsEl.textContent = total;
    }

    function renderApiHealthCard(status) {
      const healthEl = document.getElementById('dashApiHealth');
      const badgeEl = document.getElementById('dashApiBadge');
      if (!healthEl || !badgeEl) return;

      const s = status || window.PrevenTechApiStatus;
      if (!s) return;

      const card = healthEl.closest('.stat-card');
      if (s.state === 'local') {
        healthEl.textContent = 'Local';
        badgeEl.className = 'trend-badge trend-up';
        badgeEl.innerHTML = '<span class="t-ar">معاينة محلية 💻</span><span class="t-en">Local Mode 💻</span>';
        if (card) {
          card.style.cursor = 'default';
          card.onclick = null;
        }
      } else if (s.state === 'online') {
        healthEl.textContent = `${s.latencyMs} ms`;
        badgeEl.className = 'trend-badge trend-up';
        badgeEl.innerHTML = '<span class="t-ar">متصل مباشر 🟢</span><span class="t-en">Online 🟢</span>';
        if (card) {
          card.style.cursor = 'default';
          card.onclick = null;
        }
      } else if (s.state === 'auth_required') {
        healthEl.textContent = s.latencyMs ? `${s.latencyMs} ms` : '—';
        badgeEl.className = 'trend-badge trend-alert';
        badgeEl.innerHTML = '<span class="t-ar">أدخل المفتاح 🔑</span><span class="t-en">Key Needed 🔑</span>';
        if (card) {
          card.style.cursor = 'pointer';
          card.title = 'اضغط لإدخال Admin API Key';
          card.onclick = () => window.PrevenTechDashboardCloud?.refresh(true);
        }
      } else {
        healthEl.textContent = 'Offline';
        badgeEl.className = 'trend-badge trend-alert';
        badgeEl.innerHTML = '<span class="t-ar">غير متصل 🔴</span><span class="t-en">Offline 🔴</span>';
        if (card) {
          card.style.cursor = 'pointer';
          card.onclick = () => window.PrevenTechDashboardCloud?.refresh(true);
        }
      }
    }

    window.addEventListener('preventech:apistatus', (e) => renderApiHealthCard(e.detail));
    if (window.PrevenTechApiStatus) renderApiHealthCard(window.PrevenTechApiStatus);

    // ================= RECORD DETAILS MODAL & DELETE ENGINE =================
    function hideRecordModal() {
      const modal = document.getElementById('recordDetailsModal');
      if (modal) {
        modal.classList.remove('open');
        modal.style.display = 'none';
      }
    }

    const closeRecordDetailsModal = document.getElementById('closeRecordDetailsModal');
    const closeFromModalBtn = document.getElementById('closeFromModalBtn');

    if (closeRecordDetailsModal) closeRecordDetailsModal.addEventListener('click', hideRecordModal);
    if (closeFromModalBtn) closeFromModalBtn.addEventListener('click', hideRecordModal);
    
    document.addEventListener('click', (e) => {
      const modal = document.getElementById('recordDetailsModal');
      if (e.target === modal) hideRecordModal();
    });

    // View & Delete Handlers for Bookings
    window.viewBookingDetails = function (id) {
      const bookings = getStoredArray('preventech_bookings');
      const b = bookings.find(item => item.id === id);
      if (!b) return;

      const titleEl = document.getElementById('recordModalTitle');
      const subEl = document.getElementById('recordModalSubtitle');
      const bodyEl = document.getElementById('recordModalBody');
      const delBtn = document.getElementById('deleteFromModalBtn');

      if (titleEl) titleEl.innerHTML = `<span class="t-ar">معاينة حجز الموعد 📅</span><span class="t-en">Booking Details 📅</span>`;
      if (subEl) subEl.textContent = `${b.name} • ${b.id}`;

      if (bodyEl) {
        bodyEl.innerHTML = `
        <div style="background:var(--field-bg); padding:18px; border-radius:16px; border:1px solid var(--line); display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <b style="font-size:1.1rem; color:var(--ink);">${b.name}</b>
            <span class="status-tag status-confirmed">● ${b.status || 'مؤكدة'}</span>
          </div>
          <div style="font-size:.88rem; color:var(--ink-soft);">🏥 <b>الجهة الصحية / المنشأة:</b> ${b.org || 'منشأة صحية'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">📧 <b>البريد الإلكتروني:</b> ${b.email || 'غير محدد'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">📞 <b>رقم الجوال والتواصل:</b> ${b.phone || 'غير محدد'}</div>
          <div style="font-size:.88rem; color:var(--purple-deep); font-weight:700;">⚙️ <b>الحل المطلوب:</b> ${b.solution || 'استشارة تقنية'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">📅 <b>التاريخ والوقت المحدد:</b> ${b.date} • ${b.time}</div>
          ${b.notes ? `<div style="font-size:.86rem; color:var(--ink); background:var(--card); padding:12px 14px; border-radius:12px; border:1px solid var(--line); margin-top:4px; max-height:220px; overflow-y:auto; overflow-wrap:anywhere; word-break:break-word; white-space:pre-wrap; line-height:1.6;"><b>📝 الملاحظات والتفاصيل:</b><br>${escapeHtmlAttr(b.notes)}</div>` : ''}
        </div>
      `;
      }

      if (delBtn) delBtn.onclick = () => window.deleteBookingItem(b.id);
      const modal = document.getElementById('recordDetailsModal');
      if (modal) {
        modal.classList.add('open');
        modal.style.display = 'flex';
      }
    };

    window.deleteBookingItem = function (id) {
      const isAr = document.body.classList.contains('lang-ar');
      showConfirm(
        isAr ? 'تأكيد الحذف' : 'Confirm Deletion',
        isAr ? 'هل أنت تأكد من حذف هذا الحجز نهائياً من لوحة التحكم؟' : 'Are you sure you want to delete this booking?',
        () => {
          const bookings = getStoredArray('preventech_bookings');
          const filtered = bookings.filter(b => b.id !== id);
          localStorage.setItem('preventech_bookings', JSON.stringify(filtered));
          window.dispatchEvent(new Event('storage'));
          renderLiveDashboardBookings();
          renderLiveDashboardNotifications();

          hideRecordModal();
          showToast(isAr ? 'تم الحذف بنجاح 🗑️' : 'Deleted Successfully 🗑️', isAr ? 'تم حذف الحجز وإزالته من القائمة.' : 'Booking record deleted.', 'success');
        }
      );
    };

    // View & Delete Handlers for Leads / Inquiries
    window.viewLeadDetails = function (id) {
      const leads = getStoredArray('preventech_leads');
      const l = leads.find(item => item.id === id);
      if (!l) return;

      const titleEl = document.getElementById('recordModalTitle');
      const subEl = document.getElementById('recordModalSubtitle');
      const bodyEl = document.getElementById('recordModalBody');
      const delBtn = document.getElementById('deleteFromModalBtn');

      if (titleEl) titleEl.innerHTML = `<span class="t-ar">معاينة استفسار العميل 📩</span><span class="t-en">Inquiry Details 📩</span>`;
      if (subEl) subEl.textContent = `${l.name} • ${l.id || 'Lead'}`;

      if (bodyEl) {
        bodyEl.innerHTML = `
        <div style="background:var(--field-bg); padding:18px; border-radius:16px; border:1px solid var(--line); display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <b style="font-size:1.1rem; color:var(--ink);">${l.name}</b>
            <span class="status-tag status-pending">${l.title || 'رسالة تواصل'}</span>
          </div>
          <div style="font-size:.88rem; color:var(--ink-soft);">🏥 <b>الجهة الصحية:</b> ${l.org || 'جهة صحية'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">📧 <b>البريد الإلكتروني:</b> ${l.email || 'غير محدد'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">📞 <b>رقم التواصل:</b> ${l.phone || 'غير محدد'}</div>
          <div style="font-size:.88rem; color:var(--purple-deep); font-weight:700;">📌 <b>نوع الاستفسار:</b> ${l.inquiry || 'تواصل عام'}</div>
          <div style="font-size:.88rem; color:var(--ink-soft);">🕒 <b>الوقت والتاريخ:</b> ${l.date || 'اليوم'} ${l.timestamp ? '• ' + l.timestamp : ''}</div>
          <div style="font-size:.86rem; color:var(--ink); background:var(--card); padding:12px 14px; border-radius:12px; border:1px solid var(--line); margin-top:4px; max-height:220px; overflow-y:auto; overflow-wrap:anywhere; word-break:break-word; white-space:pre-wrap; line-height:1.6;">
            <b>💬 نص الرسالة والملاحظات:</b><br>"${escapeHtmlAttr(l.message || l.inquiry || 'طلب تواصل واستشارة عبر الموقع')}"
          </div>
        </div>
      `;
      }

      if (delBtn) delBtn.onclick = () => window.deleteLeadItem(l.id);
      const modal = document.getElementById('recordDetailsModal');
      if (modal) {
        modal.classList.add('open');
        modal.style.display = 'flex';
      }
    };

    window.deleteLeadItem = function (id) {
      const isAr = document.body.classList.contains('lang-ar');
      showConfirm(
        isAr ? 'تأكيد الحذف' : 'Confirm Deletion',
        isAr ? 'هل أنت تأكد من حذف هذه الرسالة نهائياً من لوحة التحكم؟' : 'Are you sure you want to delete this inquiry?',
        () => {
          const leads = getStoredArray('preventech_leads');
          const filtered = leads.filter(l => l.id !== id);
          localStorage.setItem('preventech_leads', JSON.stringify(filtered));
          window.dispatchEvent(new Event('storage'));
          renderLiveDashboardLeads();
          renderLiveDashboardNotifications();

          hideRecordModal();
          showToast(isAr ? 'تم الحذف بنجاح 🗑️' : 'Deleted Successfully 🗑️', isAr ? 'تم حذف الرسالة وإزالتها.' : 'Inquiry record deleted.', 'success');
        }
      );
    };

    // ================= LIVE WEBSITE BOOKINGS SYNC ENGINE =================
    let bookingsDisplayLimit = 25;
    window.loadMoreBookings = function () {
      bookingsDisplayLimit += 25;
      renderLiveDashboardBookings();
    };

    function renderLiveDashboardBookings() {
      const bookings = getStoredArray('preventech_bookings');

      // Update Stat Counters from real bookings
      const countVal = bookings.length;
      const confirmedVal = bookings.filter(b => {
        const st = String(b.status || 'مؤكدة').toLowerCase();
        return !st.includes('انتظار') && !st.includes('pending');
      }).length;
      const pendingVal = countVal - confirmedVal;

      const dashCount = document.getElementById('dashBookingsCount');
      const consultCount = document.getElementById('consultationsTotalCount');
      const confirmedCount = document.getElementById('consultationsConfirmedCount');
      const pendingCount = document.getElementById('consultationsPendingCount');

      if (dashCount) dashCount.textContent = countVal;
      if (consultCount) consultCount.textContent = countVal;
      if (confirmedCount) confirmedCount.textContent = confirmedVal;
      if (pendingCount) pendingCount.textContent = pendingVal;
      updateTotalRequestsCard();

      const emptyBookingsHtml = `
        <tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-soft);">
          <span class="t-ar">لا توجد حجوزات حقيقية حتى الآن</span>
          <span class="t-en">No real bookings yet</span>
        </td></tr>`;

      // Render Overview Table (Latest 5 Bookings)
      const overviewBody = document.getElementById('overviewBookingsTableBody');
      if (overviewBody) {
        overviewBody.innerHTML = bookings.length === 0 ? emptyBookingsHtml : bookings.slice(0, 5).map(b => `
        <tr>
          <td><b>${b.name}</b><br><span style="font-size:.76rem;color:var(--ink-soft);">${b.org || 'منشأة صحية'} • ${b.id}</span></td>
          <td>${b.email || '-'}<br><span style="font-size:.76rem;color:var(--ink-soft);">${b.phone || '-'}</span></td>
          <td><span style="color:var(--purple-deep); font-weight:700;">${b.solution || 'استشارة'}</span></td>
          <td>${b.date} • ${b.time}</td>
          <td><span class="status-tag status-confirmed"><span class="t-ar">● ${b.status || 'مؤكدة'}</span><span class="t-en">● ${b.status || 'Confirmed'}</span></span></td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn-action" onclick="viewBookingDetails('${b.id}')" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:6px 12px;"><span class="t-ar">معاينة 👁️</span><span class="t-en">View 👁️</span></button>
              <button class="btn-action" onclick="deleteBookingItem('${b.id}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>
            </div>
          </td>
        </tr>
      `).join('');
      }

      // Render Consultations Hub Table (Paginated for clean UX)
      const consultBody = document.getElementById('consultationsBookingsTableBody');
      if (consultBody) {
        if (bookings.length === 0) {
          consultBody.innerHTML = emptyBookingsHtml;
        } else {
          const visibleBookings = bookings.slice(0, bookingsDisplayLimit);
          let rowsHtml = visibleBookings.map(b => `
        <tr>
          <td>
            <b>${b.name}</b><br>
            <span style="font-size:.76rem;color:var(--ink-soft);">${b.org || 'منشأة صحية'} • ${b.id}</span>
          </td>
          <td>${b.solution || 'دمج واستشارة تقنية'}</td>
          <td>${b.date} • ${b.time}</td>
          <td>${b.phone}<br><span style="font-size:.76rem;color:var(--ink-soft);">${b.email}</span></td>
          <td><span class="status-tag status-confirmed"><span class="t-ar">● ${b.status || 'مؤكدة'}</span><span class="t-en">● ${b.status || 'Confirmed'}</span></span></td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn-action" onclick="viewBookingDetails('${b.id}')" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:6px 12px;"><span class="t-ar">معاينة 👁️</span><span class="t-en">View 👁️</span></button>
              <button class="btn-action" onclick="deleteBookingItem('${b.id}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>
            </div>
          </td>
        </tr>
      `).join('');
          if (bookings.length > bookingsDisplayLimit) {
            rowsHtml += `<tr><td colspan="6" style="text-align:center; padding:18px;">
              <button type="button" class="btn-primary" onclick="loadMoreBookings()" style="padding:9px 22px; font-size:.86rem;">
                <span class="t-ar">عرض المزيد (${visibleBookings.length} / ${bookings.length}) ↓</span>
                <span class="t-en">Load More (${visibleBookings.length} / ${bookings.length}) ↓</span>
              </button>
            </td></tr>`;
          }
          consultBody.innerHTML = rowsHtml;
        }
      }
    }

    renderLiveDashboardBookings();
    window.addEventListener('storage', renderLiveDashboardBookings);

    // ================= LIVE WEBSITE CONTACT LEADS & INQUIRIES SYNC ENGINE =================
    function renderLiveDashboardLeads() {
      const leads = getStoredArray('preventech_leads');

      // Update Stat Counters from real leads
      const countVal = leads.length;
      const isRead = localStorage.getItem('preventech_notifs_read') === 'true';
      const totalCountEl = document.getElementById('leadsTotalCount');
      const unreadCountEl = document.getElementById('leadsUnreadCount');
      const dashLeadsCountEl = document.getElementById('dashLeadsCount');

      if (totalCountEl) totalCountEl.textContent = countVal;
      if (unreadCountEl) unreadCountEl.textContent = isRead ? 0 : countVal;
      if (dashLeadsCountEl) dashLeadsCountEl.textContent = countVal;
      updateTotalRequestsCard();

      const emptyLeadsOverviewHtml = `
        <tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-soft);">
          <span class="t-ar">لا توجد رسائل أو استفسارات حقيقية حتى الآن</span>
          <span class="t-en">No real inquiries yet</span>
        </td></tr>`;

      const emptyLeadsFullHtml = `
        <tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-soft);">
          <span class="t-ar">لا توجد رسائل أو استفسارات حقيقية حتى الآن</span>
          <span class="t-en">No real inquiries yet</span>
        </td></tr>`;

      // Render Overview Inquiries Table (Latest 5 Leads)
      const overviewLeadsBody = document.getElementById('overviewLeadsTableBody');
      if (overviewLeadsBody) {
        overviewLeadsBody.innerHTML = leads.length === 0 ? emptyLeadsOverviewHtml : leads.slice(0, 5).map(l => `
        <tr>
          <td><b>${l.name}</b><br><span style="font-size:.76rem;color:var(--ink-soft);">${l.org || 'منشأة صحية'} • ${l.title || 'ممثل'}</span></td>
          <td>${l.email || '-'}<br><span style="font-size:.76rem;color:var(--ink-soft);">${l.phone || '-'}</span></td>
          <td><b style="color:var(--purple-deep);">${l.inquiry || 'استفسار عام'}</b><br><span style="font-size:.76rem;color:var(--ink-soft);">${l.solution || 'Mo\'eenTech'}</span></td>
          <td>${l.date || 'اليوم'} ${l.timestamp ? '• ' + l.timestamp : ''}</td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn-action" onclick="viewLeadDetails('${l.id}')" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:6px 12px;"><span class="t-ar">معاينة 👁️</span><span class="t-en">View 👁️</span></button>
              <button class="btn-action" onclick="deleteLeadItem('${l.id}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>
            </div>
          </td>
        </tr>
      `).join('');
      }

      // Render Dedicated Leads Hub Table (All Leads)
      const leadsBody = document.getElementById('leadsTableBody');
      if (leadsBody) {
        leadsBody.innerHTML = leads.length === 0 ? emptyLeadsFullHtml : leads.map(l => `
        <tr>
          <td>
            <b>${l.name}</b><br>
            <span style="font-size:.76rem;color:var(--ink-soft);">${l.title || 'ممثل جهة'} • ${l.id}</span>
          </td>
          <td>${l.org || 'جهة صحية'}<br><span style="font-size:.76rem;color:var(--purple-deep); font-weight:700;">${l.inquiry || 'استفسار'}</span></td>
          <td>${l.email}<br><span style="font-size:.76rem;color:var(--ink-soft);">${l.phone}</span></td>
          <td style="max-width:260px; white-space:normal; font-size:.82rem;">"${l.message || 'طلب تواصل واستشارة عبر الموقع'}"</td>
          <td>${l.date || 'اليوم'} ${l.timestamp ? '<br><span style="font-size:.74rem;color:var(--ink-soft);">' + l.timestamp + '</span>' : ''}</td>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn-action" onclick="viewLeadDetails('${l.id}')" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:6px 12px;"><span class="t-ar">معاينة 👁️</span><span class="t-en">View 👁️</span></button>
              <button class="btn-action" onclick="deleteLeadItem('${l.id}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>
            </div>
          </td>
        </tr>
      `).join('');
      }
    }

    renderLiveDashboardLeads();
    window.addEventListener('storage', renderLiveDashboardLeads);

    // ================= DYNAMIC NOTIFICATIONS SYNC ENGINE =================
    let notifFilterState = 'all';

    function renderLiveDashboardNotifications() {
      const bookings = getStoredArray('preventech_bookings');
      const leads = getStoredArray('preventech_leads');

      const isRead = localStorage.getItem('preventech_notifs_read') === 'true';

      let notifItems = [];

      bookings.forEach(b => {
        notifItems.push({
          id: b.id,
          type: 'consultations',
          icon: '📅',
          titleAr: `حجز موعد استشارة جديد: ${b.name}`,
          titleEn: `New Consultation Booked: ${b.name}`,
          descAr: `الجهة: <b>${b.org || 'منشأة صحية'}</b> • الموعد: <b>${b.date} (${b.time})</b> • الخدمة: ${b.solution || 'استشارة'}`,
          descEn: `Facility: <b>${b.org || 'Healthcare Facility'}</b> • Date: <b>${b.date} (${b.time})</b>`,
          timeAr: `اليوم • ${b.timestamp || b.time || '10:00 AM'}`,
          timeEn: `Today • ${b.timestamp || b.time || '10:00 AM'}`,
          targetTab: 'consultations',
          actionAr: 'عرض جدول المواعيد ←',
          actionEn: 'View Schedule →',
          unread: !isRead
        });
      });

      leads.forEach(l => {
        notifItems.push({
          id: l.id,
          type: 'leads',
          icon: '📩',
          titleAr: `رسالة تواصل جديدة: ${l.name}`,
          titleEn: `New Website Inquiry: ${l.name}`,
          descAr: `الجهة: <b>${l.org || 'منشأة صحية'}</b> • الموضوع: <b>${l.inquiry || 'استفسار عام'}</b> • الرسالة: "${l.message || l.inquiry}"`,
          descEn: `Facility: <b>${l.org || 'Facility'}</b> • Inquiry: <b>${l.inquiry || 'General'}</b>`,
          timeAr: `${l.date || 'اليوم'} • ${l.timestamp || '11:20 AM'}`,
          timeEn: `${l.date || 'Today'} • ${l.timestamp || '11:20 AM'}`,
          targetTab: 'leads',
          actionAr: 'عرض الرسائل والرد ←',
          actionEn: 'View & Reply →',
          unread: !isRead
        });
      });

      // Update counters
      const totalCount = notifItems.length;
      const consultCount = bookings.length;
      const leadsCount = leads.length;
      const unreadCount = isRead ? 0 : totalCount;

      const pageNotifTotalCount = document.getElementById('pageNotifTotalCount');
      const pageNotifConsultCount = document.getElementById('pageNotifConsultCount');
      const pageNotifLeadsCount = document.getElementById('pageNotifLeadsCount');
      const pageNotifUnreadCount = document.getElementById('pageNotifUnreadCount');
      const notifBadge = document.getElementById('notifBadge');

      if (pageNotifTotalCount) pageNotifTotalCount.textContent = totalCount;
      if (pageNotifConsultCount) pageNotifConsultCount.textContent = consultCount;
      if (pageNotifLeadsCount) pageNotifLeadsCount.textContent = leadsCount;
      if (pageNotifUnreadCount) pageNotifUnreadCount.textContent = unreadCount;

      if (notifBadge) {
        if (unreadCount > 0) {
          notifBadge.style.display = 'block';
          notifBadge.textContent = unreadCount;
        } else {
          notifBadge.style.display = 'none';
        }
      }

      // Filter items
      const filteredItems = notifItems.filter(item => {
        if (notifFilterState === 'all') return true;
        return item.type === notifFilterState;
      });

      const listContainer = document.getElementById('dynamicNotifList');
      if (listContainer) {
        if (filteredItems.length === 0) {
          listContainer.innerHTML = `<div style="text-align:center; padding:40px; color:var(--ink-soft);"><span class="t-ar">لا توجد إشعارات حالياً</span><span class="t-en">No notifications currently</span></div>`;
        } else {
          listContainer.innerHTML = filteredItems.map(n => `
            <div class="notif-item ${n.unread ? 'unread' : ''}" onclick="${n.type === 'consultations' ? `viewBookingDetails('${n.id}')` : `viewLeadDetails('${n.id}')`}">
              <div class="notif-icon">${n.icon}</div>
              <div class="notif-content">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  <div class="notif-title"><span class="t-ar">${n.titleAr}</span><span class="t-en">${n.titleEn}</span></div>
                  <span class="status-tag status-confirmed"><span class="t-ar">جديد</span><span class="t-en">New</span></span>
                </div>
                <div class="notif-desc">
                  <span class="t-ar">${n.descAr}</span>
                  <span class="t-en">${n.descEn}</span>
                </div>
                <div class="notif-footer">
                  <span class="notif-time"><span class="t-ar">${n.timeAr}</span><span class="t-en">${n.timeEn}</span></span>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <button class="btn-action" onclick="event.stopPropagation(); ${n.type === 'consultations' ? `viewBookingDetails('${n.id}')` : `viewLeadDetails('${n.id}')`}" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:5px 12px; font-size:.78rem;"><span class="t-ar">معاينة 👁️</span><span class="t-en">View 👁️</span></button>
                    <button class="btn-action" onclick="event.stopPropagation(); ${n.type === 'consultations' ? `deleteBookingItem('${n.id}')` : `deleteLeadItem('${n.id}')`}" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:5px 12px; font-size:.78rem;"><span class="t-ar">حذف 🗑️</span><span class="t-en">Delete 🗑️</span></button>
                  </div>
                </div>
              </div>
            </div>
          `).join('');

          // Re-bind click handlers for dynamic nav-triggers inside list
          listContainer.querySelectorAll('.nav-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
              const tab = trigger.getAttribute('data-tab');
              if (tab) switchTab(tab);
            });
          });
        }
      }
    }

    // Filter Listeners
    document.querySelectorAll('[data-notif-filter]').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('[data-notif-filter]').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        notifFilterState = pill.getAttribute('data-notif-filter');
        renderLiveDashboardNotifications();
      });
    });

    // Mark all as read button
    const btnMarkAllRead = document.getElementById('pageMarkReadBtn');
    if (btnMarkAllRead) {
      btnMarkAllRead.addEventListener('click', () => {
        localStorage.setItem('preventech_notifs_read', 'true');
        renderLiveDashboardNotifications();
        showToast('تم التحديد كمقروء', 'تم تحديد جميع التنبيهات كمقروءة وإلغاء شارة التنبيه.', 'success');
      });
    }

    renderLiveDashboardNotifications();
    window.addEventListener('storage', renderLiveDashboardNotifications);

    // ================= BOOKING AVAILABILITY MANAGER =================
    const defaultAvailability = {
      days: [0, 1, 2, 3, 4], // Sun, Mon, Tue, Wed, Thu
      slots: [
        { ar: "09:00 صباحًا", en: "09:00 AM", active: true },
        { ar: "10:00 صباحًا", en: "10:00 AM", active: true },
        { ar: "11:30 صباحًا", en: "11:30 AM", active: true },
        { ar: "01:00 ظهرًا", en: "01:00 PM", active: true },
        { ar: "02:30 ظهرًا", en: "02:30 PM", active: true },
        { ar: "04:00 عصرًا", en: "04:00 PM", active: true }
      ]
    };

    function getBookingAvailability() {
      try {
        const raw = localStorage.getItem('preventech_booking_availability');
        if (raw) return JSON.parse(raw);
      } catch (e) { }
      return defaultAvailability;
    }

    function renderAvailabilityCMS() {
      const avail = getBookingAvailability();

      // Days Checkboxes
      document.querySelectorAll('.cms-day-cb').forEach(cb => {
        const val = parseInt(cb.value, 10);
        cb.checked = avail.days.includes(val);
      });

      // Time Slots Grid
      const container = document.getElementById('cmsTimeSlotsGrid');
      if (container) {
        container.innerHTML = avail.slots.map((s, idx) => `
          <div style="display:flex; align-items:center; justify-content:space-between; background:var(--field-bg); padding:8px 12px; border-radius:10px; border:1px solid var(--line);">
            <div style="font-size:.84rem; font-weight:700; color:var(--ink);">
              <span class="t-ar">${s.ar}</span> / <span class="t-en">${s.en}</span>
            </div>
            <button type="button" onclick="deleteTimeSlot(${idx})" style="color:var(--danger); font-size:.8rem; cursor:pointer;" title="حذف الفترة">✖</button>
          </div>
        `).join('');
      }

      const activeSlotsEl = document.getElementById('consultationsActiveSlotsCount');
      if (activeSlotsEl) {
        const slots = Array.isArray(avail.slots) ? avail.slots : [];
        activeSlotsEl.textContent = slots.filter(s => s && s.active !== false).length;
      }
    }

    window.deleteTimeSlot = function (idx) {
      const avail = getBookingAvailability();
      avail.slots.splice(idx, 1);
      localStorage.setItem('preventech_booking_availability', JSON.stringify(avail));
      window.dispatchEvent(new Event('storage'));
      renderAvailabilityCMS();
      showToast('حذف فترة زمنية', 'تم حذف الفترة الزمنية بنجاح.', 'info');
    };

    const addTimeSlotBtn = document.getElementById('addTimeSlotBtn');
    if (addTimeSlotBtn) {
      addTimeSlotBtn.addEventListener('click', () => {
        const ar = document.getElementById('addSlotAr').value.trim();
        const en = document.getElementById('addSlotEn').value.trim();
        if (!ar || !en) {
          showToast('تنبيه', 'يرجى إدخال اسم الفترة بالعربي والإنجليزي.', 'warning');
          return;
        }
        const avail = getBookingAvailability();
        avail.slots.push({ ar: ar, en: en, active: true });
        localStorage.setItem('preventech_booking_availability', JSON.stringify(avail));
        window.dispatchEvent(new Event('storage'));
        document.getElementById('addSlotAr').value = '';
        document.getElementById('addSlotEn').value = '';
        renderAvailabilityCMS();
        showToast('إضافة فترة', `تمت إضافة الفترة ${ar} بنجاح!`, 'success');
      });
    }

    renderAvailabilityCMS();
    loadCmsFromStorage();

    window.addEventListener('preventech:cmsremote', () => {
      const activeEl = document.activeElement;
      const editingCms = activeEl && activeEl.closest && activeEl.closest('#view-cms') && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
      if (!editingCms) {
        renderAvailabilityCMS();
        loadCmsFromStorage();
      }
    });

    // ================= TRAINING & TESTIMONIALS MANAGEMENT =================
    const DEFAULT_DASH_TRAINING_CFG = {
      max_pdf_mb: 5,
      section: {
        title_ar: 'فرص التدريب',
        title_en: 'Training Opportunities',
        desc_ar: 'انضم إلى برامج التدريب والتطوير المهني في PrevenTech واكتسب خبرة عملية في تطوير تقنيات الرعاية الصحية الذكية والذكاء الاصطناعي الطبي.',
        desc_en: 'Join PrevenTech’s professional training programs and gain hands-on experience building AI-driven Healthcare Technology & Digital Health innovations.',
        banner_image: '',
        banner_title_ar: 'بيئة ابتكار صحي متكاملة',
        banner_title_en: 'HealthTech Innovation Hub',
        banner_desc_ar: 'إشراف مباشر • مشاريع تقنية وطبية حقيقية • شهادات وتطوير مهني',
        banner_desc_en: 'Direct Mentorship • Real AI HealthTech Projects • Career Growth'
      },
      types: [
        { id: 'TRTYPE-COOP', name_en: 'Cooperative Training', name_ar: 'التدريب التعاوني (COOP)', active: true, sort_order: 1 },
        { id: 'TRTYPE-SUMMER', name_en: 'Summer Training', name_ar: 'التدريب الصيفي', active: true, sort_order: 2 },
        { id: 'TRTYPE-GDP', name_en: 'Graduate Development Program (GDP)', name_ar: 'برنامج تطوير الخريجين (GDP)', active: true, sort_order: 3 }
      ]
    };

    const TRAINING_CFG_KEY = 'preventech_training_config_v1';
    const TRAINING_APPS_KEY = 'preventech_training_apps_admin_v1';
    const TRAINING_APPS_LOCAL_KEY = 'preventech_training_apps_local_v1';
    const TESTIMONIALS_ADMIN_KEY = 'preventech_testimonials_admin_v1';
    const TESTIMONIALS_LOCAL_KEY = 'preventech_testimonials_admin_local_v1';
    const TESTIMONIALS_PUBLIC_KEY = 'preventech_testimonials_public_v1';

    function dashApiReady() {
      return !!(window.PrevenTechDashboardCloud && window.PrevenTechDashboardCloud.isApiReady && window.PrevenTechDashboardCloud.isApiReady());
    }

    function getDashTrainingConfig() {
      if (dashApiReady() && window.__ptLiveTraining?.config && Array.isArray(window.__ptLiveTraining.config.types)) {
        const parsed = window.__ptLiveTraining.config;
        return {
          max_pdf_mb: Math.max(1, Math.min(25, parseInt(parsed.max_pdf_mb, 10) || 5)),
          section: Object.assign({}, DEFAULT_DASH_TRAINING_CFG.section, parsed.section || {}),
          types: parsed.types
        };
      }
      try {
        const raw = localStorage.getItem(TRAINING_CFG_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.types)) {
            return {
              max_pdf_mb: Math.max(1, Math.min(25, parseInt(parsed.max_pdf_mb, 10) || 5)),
              section: Object.assign({}, DEFAULT_DASH_TRAINING_CFG.section, parsed.section || {}),
              types: parsed.types
            };
          }
        }
      } catch (e) { }
      return JSON.parse(JSON.stringify(DEFAULT_DASH_TRAINING_CFG));
    }

    function getDashTrainingApps() {
      if (dashApiReady() && window.__ptLiveTraining?.loaded && Array.isArray(window.__ptLiveTraining.apps)) {
        return window.__ptLiveTraining.apps;
      }
      const key = dashApiReady() ? TRAINING_APPS_KEY : TRAINING_APPS_LOCAL_KEY;
      return getStoredArray(key);
    }

    function getDashTestimonialsKey() {
      return dashApiReady() ? TESTIMONIALS_ADMIN_KEY : TESTIMONIALS_LOCAL_KEY;
    }

    function getDashTestimonials() {
      if (dashApiReady() && window.__ptLiveTraining?.loaded && Array.isArray(window.__ptLiveTraining.testimonials)) {
        return window.__ptLiveTraining.testimonials;
      }
      return getStoredArray(getDashTestimonialsKey());
    }

    function syncLocalPublicTestimonialsMirror(list) {
      if (dashApiReady()) return;
      const published = (list || [])
        .filter(t => t && t.status === 'approved' && !t.hidden)
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
      localStorage.setItem(TESTIMONIALS_PUBLIC_KEY, JSON.stringify(published));
      window.dispatchEvent(new Event('storage'));
    }

    async function persistDashTrainingConfig(cfg, notifyMsg) {
      localStorage.setItem(TRAINING_CFG_KEY, JSON.stringify(cfg));
      if (dashApiReady()) {
        try {
          await window.PrevenTechDashboardCloud.saveTrainingConfig(cfg);
        } catch (err) {
          showToast('خطأ في الحفظ', err?.message || 'تعذر حفظ إعدادات التدريب على السيرفر.', 'danger');
          return false;
        }
      } else {
        window.dispatchEvent(new Event('storage'));
      }
      renderDashTrainingConfig();
      renderDashTrainingApps();
      if (notifyMsg) showToast('تم التحديث ✅', notifyMsg, 'success');
      return true;
    }

    function populateTrainingTypeSelects(selectedVal = '') {
      const cfg = getDashTrainingConfig();
      const filterSel = document.getElementById('trFilterType');
      const modalSel = document.getElementById('admRvType');

      if (filterSel) {
        const cur = filterSel.value;
        filterSel.innerHTML = `<option value="">كل أنواع التدريب / All Types</option>` +
          cfg.types.map(t => `<option value="${escapeHtmlAttr(t.name_en || t.name_ar)}">${escapeHtmlAttr(t.name_ar || t.name_en)} (${escapeHtmlAttr(t.name_en || '')})</option>`).join('');
        if (cur) filterSel.value = cur;
      }

      if (modalSel) {
        const activeTypes = cfg.types.filter(t => t && t.active !== false);
        const list = activeTypes.length ? activeTypes : cfg.types;
        modalSel.innerHTML = list.map(t => {
          const val = t.name_en || t.name_ar || '';
          return `<option value="${escapeHtmlAttr(val)}" data-type-id="${escapeHtmlAttr(t.id || '')}">${escapeHtmlAttr(t.name_ar || val)} — ${escapeHtmlAttr(val)}</option>`;
        }).join('');
        if (selectedVal) {
          if (![...modalSel.options].some(o => o.value === selectedVal)) {
            const extra = document.createElement('option');
            extra.value = selectedVal;
            extra.textContent = selectedVal;
            modalSel.appendChild(extra);
          }
          modalSel.value = selectedVal;
        }
      }
    }

    function renderDashTrainingConfig() {
      const cfg = getDashTrainingConfig();
      const typesContainer = document.getElementById('trainingTypesList');

      const tArEl = document.getElementById('trSectionTitleAr');
      const tEnEl = document.getElementById('trSectionTitleEn');
      const dArEl = document.getElementById('trSectionDescAr');
      const dEnEl = document.getElementById('trSectionDescEn');
      const maxMbEl = document.getElementById('trMaxPdfMb');
      const bTitleArEl = document.getElementById('trBannerTitleAr');
      const bTitleEnEl = document.getElementById('trBannerTitleEn');
      const bDescArEl = document.getElementById('trBannerDescAr');
      const bDescEnEl = document.getElementById('trBannerDescEn');
      const bImgPrev = document.getElementById('trBannerImgPreview');
      const bImgPh = document.getElementById('trBannerImgPlaceholder');
      const bClearBtn = document.getElementById('trBannerClearImgBtn');

      if (tArEl && document.activeElement !== tArEl) tArEl.value = cfg.section?.title_ar || '';
      if (tEnEl && document.activeElement !== tEnEl) tEnEl.value = cfg.section?.title_en || '';
      if (dArEl && document.activeElement !== dArEl) dArEl.value = cfg.section?.desc_ar || '';
      if (dEnEl && document.activeElement !== dEnEl) dEnEl.value = cfg.section?.desc_en || '';
      if (maxMbEl && document.activeElement !== maxMbEl) maxMbEl.value = cfg.max_pdf_mb || 5;
      if (bTitleArEl && document.activeElement !== bTitleArEl) bTitleArEl.value = cfg.section?.banner_title_ar || DEFAULT_DASH_TRAINING_CFG.section.banner_title_ar;
      if (bTitleEnEl && document.activeElement !== bTitleEnEl) bTitleEnEl.value = cfg.section?.banner_title_en || DEFAULT_DASH_TRAINING_CFG.section.banner_title_en;
      if (bDescArEl && document.activeElement !== bDescArEl) bDescArEl.value = cfg.section?.banner_desc_ar || DEFAULT_DASH_TRAINING_CFG.section.banner_desc_ar;
      if (bDescEnEl && document.activeElement !== bDescEnEl) bDescEnEl.value = cfg.section?.banner_desc_en || DEFAULT_DASH_TRAINING_CFG.section.banner_desc_en;

      const bannerImg = (cfg.section?.banner_image || '').trim();
      if (bImgPrev && bImgPh && bClearBtn) {
        if (bannerImg && bannerImg.length > 5) {
          bImgPrev.src = bannerImg;
          bImgPrev.style.display = 'block';
          bImgPh.style.display = 'none';
          bClearBtn.style.display = 'inline-flex';
        } else {
          bImgPrev.style.display = 'none';
          bImgPrev.removeAttribute('src');
          bImgPh.style.display = 'block';
          bClearBtn.style.display = 'none';
        }
      }

      populateTrainingTypeSelects();

      if (!typesContainer) return;
      if (!cfg.types || cfg.types.length === 0) {
        typesContainer.innerHTML = `<div style="text-align:center; padding:18px; color:var(--ink-soft);">لا توجد أنواع تدريب مضافة بعد.</div>`;
        return;
      }

      typesContainer.innerHTML = cfg.types.map((t, idx) => `
        <div class="pt-type-row ${t.active === false ? 'inactive' : ''}">
          <div class="pt-type-info">
            <b>${escapeHtmlAttr(t.name_ar || t.name_en)}</b>
            <span>${escapeHtmlAttr(t.name_en || t.name_ar)} • <span style="color:${t.active === false ? 'var(--danger)' : 'var(--success)'}; font-weight:700;">${t.active === false ? 'متوقف / Paused' : 'مفعّل بالموقع / Active'}</span></span>
          </div>
          <div class="pt-type-actions">
            <button type="button" class="btn-action" onclick="toggleTrainingTypeActive(${idx})" style="padding:6px 12px; font-size:.78rem;">
              <i class="fa-solid ${t.active === false ? 'fa-check' : 'fa-pause'}"></i>
              ${t.active === false ? 'تفعيل' : 'إيقاف مؤقت'}
            </button>
            <button type="button" class="btn-action" onclick="openEditTrainingTypeModal(${idx})" style="padding:6px 12px; font-size:.78rem; color:var(--purple-deep); border-color:var(--purple);">
              <i class="fa-regular fa-pen-to-square"></i> تعديل
            </button>
            <button type="button" class="btn-action" onclick="deleteTrainingType(${idx})" style="padding:6px 12px; font-size:.78rem; background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3);">
              <i class="fa-regular fa-trash-can"></i> حذف
            </button>
          </div>
        </div>
      `).join('');
    }

    const addTrainingTypeBtn = document.getElementById('addTrainingTypeBtn');
    if (addTrainingTypeBtn) {
      addTrainingTypeBtn.addEventListener('click', async () => {
        const arInp = document.getElementById('newTrainingTypeAr');
        const enInp = document.getElementById('newTrainingTypeEn');
        const nameAr = arInp ? arInp.value.trim() : '';
        const nameEn = enInp ? enInp.value.trim() : '';
        if (!nameAr && !nameEn) {
          showToast('حقول مطلوبة', 'أدخل اسم نوع التدريب بالعربي أو الإنجليزي.', 'warning');
          return;
        }
        const cfg = getDashTrainingConfig();
        cfg.types.push({
          id: 'TRTYPE-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
          name_ar: nameAr || nameEn,
          name_en: nameEn || nameAr,
          active: true,
          sort_order: cfg.types.length + 1
        });
        const ok = await persistDashTrainingConfig(cfg, `تمت إضافة نوع التدريب "${nameEn || nameAr}" وتحديث نماذج الموقع.`);
        if (ok) {
          if (arInp) arInp.value = '';
          if (enInp) enInp.value = '';
        }
      });
    }

    window.toggleTrainingTypeActive = async function (idx) {
      const cfg = getDashTrainingConfig();
      if (!cfg.types[idx]) return;
      cfg.types[idx].active = cfg.types[idx].active === false;
      await persistDashTrainingConfig(cfg, 'تم تحديث حالة ظهور نوع التدريب على الموقع.');
    };

    let editingTypeIdx = null;
    const editTypeModal = document.getElementById('editTrainingTypeModal');
    window.openEditTrainingTypeModal = function (idx) {
      const cfg = getDashTrainingConfig();
      const item = cfg.types[idx];
      if (!item || !editTypeModal) return;
      editingTypeIdx = idx;
      document.getElementById('editTypeNameAr').value = item.name_ar || '';
      document.getElementById('editTypeNameEn').value = item.name_en || '';
      editTypeModal.classList.add('open');
      editTypeModal.style.display = 'flex';
    };

    function closeEditTypeModal() {
      if (!editTypeModal) return;
      editTypeModal.classList.remove('open');
      editTypeModal.style.display = 'none';
      editingTypeIdx = null;
    }

    ['closeEditTrainingTypeBtn', 'cancelEditTypeBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', closeEditTypeModal);
    });

    const editTypeForm = document.getElementById('editTrainingTypeForm');
    if (editTypeForm) {
      editTypeForm.addEventListener('submit', async () => {
        if (editingTypeIdx === null) return;
        const nameAr = document.getElementById('editTypeNameAr').value.trim();
        const nameEn = document.getElementById('editTypeNameEn').value.trim();
        if (!nameAr && !nameEn) return;
        const cfg = getDashTrainingConfig();
        if (cfg.types[editingTypeIdx]) {
          cfg.types[editingTypeIdx].name_ar = nameAr || nameEn;
          cfg.types[editingTypeIdx].name_en = nameEn || nameAr;
        }
        closeEditTypeModal();
        await persistDashTrainingConfig(cfg, 'تم تعديل اسم نوع التدريب بنجاح.');
      });
    }

    window.deleteTrainingType = function (idx) {
      const cfg = getDashTrainingConfig();
      const item = cfg.types[idx];
      if (!item) return;
      showConfirm(
        'حذف نوع التدريب',
        `هل أنت متأكد من حذف "${item.name_ar || item.name_en}" من قائمة التدريب؟`,
        async () => {
          cfg.types.splice(idx, 1);
          await persistDashTrainingConfig(cfg, 'تم حذف نوع التدريب بنجاح.');
        }
      );
    };

    const trBannerImageInput = document.getElementById('trBannerImageInput');
    if (trBannerImageInput) {
      trBannerImageInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          showToast('خطأ في الملف', 'يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP, SVG).', 'danger');
          return;
        }
        compressImageToDataUrl(file, 1200, async (dataUrl) => {
          const cfg = getDashTrainingConfig();
          cfg.section = Object.assign({}, DEFAULT_DASH_TRAINING_CFG.section, cfg.section || {}, { banner_image: dataUrl });
          trBannerImageInput.value = '';
          await persistDashTrainingConfig(cfg, 'تم حفظ صورة بنر التدريب وتحديثها على الموقع فوراً.');
        });
      });
    }

    const trBannerClearImgBtn = document.getElementById('trBannerClearImgBtn');
    if (trBannerClearImgBtn) {
      trBannerClearImgBtn.addEventListener('click', async () => {
        const cfg = getDashTrainingConfig();
        cfg.section = Object.assign({}, DEFAULT_DASH_TRAINING_CFG.section, cfg.section || {}, { banner_image: '' });
        await persistDashTrainingConfig(cfg, 'تمت إزالة الصورة واستعادة البنر الافتراضي.');
      });
    }

    const saveTrainingConfigBtn = document.getElementById('saveTrainingConfigBtn');
    if (saveTrainingConfigBtn) {
      saveTrainingConfigBtn.addEventListener('click', async () => {
        const cfg = getDashTrainingConfig();
        const maxMb = parseInt(document.getElementById('trMaxPdfMb')?.value || '5', 10) || 5;
        cfg.max_pdf_mb = Math.max(1, Math.min(25, maxMb));
        cfg.section = Object.assign({}, cfg.section || {}, {
          title_ar: document.getElementById('trSectionTitleAr')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.title_ar,
          title_en: document.getElementById('trSectionTitleEn')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.title_en,
          desc_ar: document.getElementById('trSectionDescAr')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.desc_ar,
          desc_en: document.getElementById('trSectionDescEn')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.desc_en,
          banner_title_ar: document.getElementById('trBannerTitleAr')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.banner_title_ar,
          banner_title_en: document.getElementById('trBannerTitleEn')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.banner_title_en,
          banner_desc_ar: document.getElementById('trBannerDescAr')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.banner_desc_ar,
          banner_desc_en: document.getElementById('trBannerDescEn')?.value.trim() || DEFAULT_DASH_TRAINING_CFG.section.banner_desc_en
        });
        await persistDashTrainingConfig(cfg, 'تم حفظ إعدادات التدريب والبنر وحجم ملفات PDF وتحديث الموقع.');
      });
    }

    // ---- Training Applications ----
    function formatTrainingStatusBadge(status) {
      const map = {
        new: { cls: 'pt-badge-new', label: 'New • طلب جديد' },
        under_review: { cls: 'pt-badge-review', label: 'Under Review • قيد المراجعة' },
        accepted: { cls: 'pt-badge-accepted', label: 'Accepted • مقبول' },
        rejected: { cls: 'pt-badge-rejected', label: 'Rejected • مرفوض' }
      };
      const meta = map[status] || map.new;
      return `<span class="pt-badge ${meta.cls}">${meta.label}</span>`;
    }

    function formatIsoDateShort(iso) {
      if (!iso) return '-';
      try {
        return new Date(iso).toLocaleString('en-GB', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      } catch {
        return String(iso);
      }
    }

    function renderDashTrainingApps() {
      const apps = getDashTrainingApps();
      const total = apps.length;
      const newCnt = apps.filter(a => (a.status || 'new') === 'new').length;
      const revCnt = apps.filter(a => a.status === 'under_review').length;
      const accCnt = apps.filter(a => a.status === 'accepted').length;

      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt('trStatTotal', total);
      setTxt('trStatNew', newCnt);
      setTxt('trStatReview', revCnt);
      setTxt('trStatAccepted', accCnt);

      const q = (document.getElementById('trFilterSearch')?.value || '').trim().toLowerCase();
      const typeFilter = (document.getElementById('trFilterType')?.value || '').trim().toLowerCase();
      const statusFilter = (document.getElementById('trFilterStatus')?.value || '').trim();

      const filtered = apps.filter(a => {
        if (statusFilter && (a.status || 'new') !== statusFilter) return false;
        if (typeFilter && String(a.training_type || '').toLowerCase() !== typeFilter) return false;
        if (q) {
          const hay = [a.id, a.full_name, a.email, a.phone, a.university, a.major, a.training_type].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const tbody = document.getElementById('trainingApplicationsTableBody');
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:34px;color:var(--ink-soft);">لا توجد طلبات تدريب مطابقة حتى الآن</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(a => `
        <tr>
          <td>
            <div class="pt-app-cell-stack">
              <span class="pt-app-name">${escapeHtmlAttr(a.full_name)}</span>
              <span class="pt-app-sub">${escapeHtmlAttr(a.university)}</span>
              <span class="pt-app-id">${escapeHtmlAttr(a.id)}</span>
            </div>
          </td>
          <td>
            <div class="pt-app-cell-stack">
              <span style="font-size:.86rem; font-weight:700; color:var(--ink);">${escapeHtmlAttr(a.major)}</span>
              <span class="pt-app-sub">GPA: <b style="color:var(--ink);">${escapeHtmlAttr(a.gpa)}</b></span>
            </div>
          </td>
          <td>
            <div class="pt-app-cell-stack">
              <span style="font-size:.86rem; font-weight:700; color:var(--ink); direction:ltr; unicode-bidi:embed;"><i class="fa-regular fa-envelope" style="color:var(--purple); margin-inline-end:6px;"></i>${escapeHtmlAttr(a.email)}</span>
              <span class="pt-app-sub" style="direction:ltr; unicode-bidi:embed;"><i class="fa-solid fa-phone" style="color:var(--mint); margin-inline-end:6px;"></i>${escapeHtmlAttr(a.phone)}</span>
            </div>
          </td>
          <td>
            <div class="pt-app-cell-stack">
              <span class="pt-badge pt-badge-new" style="width:fit-content;">${escapeHtmlAttr(a.training_type)}</span>
              <span class="pt-app-sub"><i class="fa-regular fa-clock" style="margin-inline-end:5px;"></i>${escapeHtmlAttr(a.training_duration)}</span>
              <span class="pt-app-sub"><i class="fa-regular fa-calendar" style="margin-inline-end:5px;"></i>${escapeHtmlAttr(a.expected_start_date)}</span>
            </div>
          </td>
          <td>
            <div class="pt-pdf-pill-group">
              <div class="pt-pdf-row">
                <span class="pt-pdf-row-label"><i class="fa-regular fa-file-pdf" style="color:var(--purple); margin-inline-end:5px;"></i>السيرة (CV)</span>
                <div class="pt-pdf-row-btns">
                  <button type="button" class="pt-pdf-btn" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'cv', false)" title="فتح"><i class="fa-regular fa-eye"></i> فتح</button>
                  <button type="button" class="pt-pdf-btn" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'cv', true)" title="تحميل"><i class="fa-solid fa-download"></i> تحميل</button>
                </div>
              </div>
              <div class="pt-pdf-row">
                <span class="pt-pdf-row-label"><i class="fa-solid fa-building-columns" style="color:var(--mint); margin-inline-end:5px;"></i>خطاب الجامعة</span>
                <div class="pt-pdf-row-btns">
                  <button type="button" class="pt-pdf-btn" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'letter', false)" title="فتح"><i class="fa-regular fa-eye"></i> فتح</button>
                  <button type="button" class="pt-pdf-btn" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'letter', true)" title="تحميل"><i class="fa-solid fa-download"></i> تحميل</button>
                </div>
              </div>
            </div>
          </td>
          <td>
            <div class="pt-app-cell-stack">
              ${formatTrainingStatusBadge(a.status || 'new')}
              <span class="pt-app-sub">${formatIsoDateShort(a.created_at)}</span>
            </div>
          </td>
          <td>
            <div style="display:flex; gap:8px; align-items:center;">
              <button type="button" class="btn-action" onclick="openTrainingAppDetails('${escapeHtmlAttr(a.id)}')" style="background:var(--grad-soft); color:var(--purple-deep); border-color:var(--purple); padding:7px 14px; font-weight:700;"><i class="fa-regular fa-eye"></i> معاينة</button>
              <button type="button" class="btn-action" onclick="deleteTrainingApplicationItem('${escapeHtmlAttr(a.id)}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:7px 12px;"><i class="fa-regular fa-trash-can"></i> حذف</button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    ['trFilterSearch', 'trFilterType', 'trFilterStatus'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', renderDashTrainingApps);
        el.addEventListener('change', renderDashTrainingApps);
      }
    });

    const refreshTrainingBtn = document.getElementById('refreshTrainingBtn');
    if (refreshTrainingBtn) {
      refreshTrainingBtn.addEventListener('click', () => {
        if (dashApiReady()) window.PrevenTechDashboardCloud.refresh(true);
        else renderDashTrainingApps();
      });
    }

    function getLocalPdfBlob(appId, docType) {
      return new Promise((resolve) => {
        if (!window.indexedDB) { resolve(null); return; }
        try {
          const req = window.indexedDB.open('PrevenTechLocalPdfs', 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
          };
          req.onsuccess = (e) => {
            const db = e.target.result;
            const tx = db.transaction('files', 'readonly');
            const getReq = tx.objectStore('files').get(`${appId}_${docType}`);
            getReq.onsuccess = () => {
              const res = getReq.result;
              if (!res) { resolve(null); return; }
              if (res instanceof Blob) {
                resolve(res);
                return;
              }
              if (res && res.bytes) {
                resolve(new Blob([res.bytes], { type: res.type || 'application/pdf' }));
                return;
              }
              resolve(null);
            };
            getReq.onerror = () => resolve(null);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }

    const pdfPreviewModal = document.getElementById('pdfPreviewModal');
    const pdfPreviewFrame = document.getElementById('pdfPreviewFrame');
    let activePdfBlobUrl = null;

    function closePdfPreviewModal() {
      if (!pdfPreviewModal) return;
      pdfPreviewModal.classList.remove('open');
      pdfPreviewModal.style.display = 'none';
      if (pdfPreviewFrame) pdfPreviewFrame.src = 'about:blank';
      if (activePdfBlobUrl) {
        const toRevoke = activePdfBlobUrl;
        activePdfBlobUrl = null;
        setTimeout(() => URL.revokeObjectURL(toRevoke), 1000);
      }
    }

    const closePdfBtn = document.getElementById('closePdfPreviewBtn');
    if (closePdfBtn) closePdfBtn.addEventListener('click', closePdfPreviewModal);
    if (pdfPreviewModal) {
      pdfPreviewModal.addEventListener('click', (e) => {
        if (e.target === pdfPreviewModal) closePdfPreviewModal();
      });
    }

    function triggerBlobDownload(blobUrl, fileName) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    function dataUrlToBlob(dataUrl) {
      try {
        const parts = String(dataUrl).split(',');
        if (parts.length !== 2) return null;
        const bin = atob(parts[1]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new Blob([arr], { type: 'application/pdf' });
      } catch {
        return null;
      }
    }

    function buildLocalPreviewSummaryPdfBlob(app, docType) {
      const toAsciiPdf = (val) => String(val ?? '-')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/([()\\])/g, '\\$1') || '-';

      const docLabel = docType === 'letter' ? 'University Training Letter' : 'Curriculum Vitae (CV)';
      const lines = [
        `PrevenTech Training Portal - ${docLabel}`,
        `------------------------------------------------------------`,
        `Application ID : ${toAsciiPdf(app?.id)}`,
        `Applicant Name : ${toAsciiPdf(app?.full_name)}`,
        `Email Address  : ${toAsciiPdf(app?.email)}`,
        `Phone Number   : ${toAsciiPdf(app?.phone)}`,
        `University     : ${toAsciiPdf(app?.university)}`,
        `Major          : ${toAsciiPdf(app?.major)}`,
        `GPA            : ${toAsciiPdf(app?.gpa)}`,
        `Program Track  : ${toAsciiPdf(app?.training_type)}`,
        `Start Date     : ${toAsciiPdf(app?.expected_start_date)}`,
        `Duration       : ${toAsciiPdf(app?.training_duration)}`,
        `Original File  : ${toAsciiPdf(docType === 'letter' ? app?.letter_filename : app?.cv_filename)}`,
        `------------------------------------------------------------`,
        `Local Preview Notice: This earlier test record had no binary`,
        `PDF cached before the update. Submit a new application to test`,
        `opening and downloading the exact uploaded PDF file.`
      ];

      let stream = 'BT\n/F1 12 Tf\n50 760 Td\n18 TL\n';
      lines.forEach((ln, idx) => {
        stream += (idx === 0 ? `(${ln}) Tj\n` : `T* (${ln}) Tj\n`);
      });
      stream += 'ET\n';

      const objects = [
        '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
        '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
        '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
        `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`,
        '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n'
      ];

      let pdf = '%PDF-1.4\n';
      const offsets = [0];
      for (const obj of objects) {
        offsets.push(pdf.length);
        pdf += obj;
      }
      const xrefOffset = pdf.length;
      pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
      for (let i = 1; i < offsets.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
      }
      pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
      return new Blob([pdf], { type: 'application/pdf' });
    }

    window.openTrainingAppPdf = async function (appId, docType, download = false) {
      const app = getDashTrainingApps().find(x => x.id === appId);
      const preferredName = (docType === 'letter' ? app?.letter_filename : app?.cv_filename) || `${appId}_${docType}.pdf`;
      try {
        let blob = null;
        if (dashApiReady()) {
          blob = await window.PrevenTechDashboardCloud.fetchTrainingPdfBlob(appId, docType);
        } else {
          const dataUrl = docType === 'letter' ? app?.letter_data_url : app?.cv_data_url;
          if (dataUrl) blob = dataUrlToBlob(dataUrl);
          if (!blob) blob = await getLocalPdfBlob(appId, docType);
          if (!blob) {
            blob = buildLocalPreviewSummaryPdfBlob(app, docType);
          }
        }
        const pdfBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(pdfBlob);

        if (download) {
          triggerBlobDownload(blobUrl, preferredName);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
          return;
        }

        if (pdfPreviewModal && pdfPreviewFrame) {
          if (activePdfBlobUrl) URL.revokeObjectURL(activePdfBlobUrl);
          activePdfBlobUrl = blobUrl;
          document.getElementById('pdfPreviewTitle').textContent = `${app?.full_name || appId} — ${preferredName}`;
          const newTabBtn = document.getElementById('pdfPreviewNewTabBtn');
          if (newTabBtn) newTabBtn.href = blobUrl;
          const dlBtn = document.getElementById('pdfPreviewDownloadBtn');
          if (dlBtn) dlBtn.onclick = () => triggerBlobDownload(blobUrl, preferredName);
          pdfPreviewFrame.src = blobUrl;
          pdfPreviewModal.classList.add('open');
          pdfPreviewModal.style.display = 'flex';
        } else {
          window.open(blobUrl, '_blank', 'noopener');
        }
      } catch (err) {
        showToast('تعذر فتح الملف', err?.message || 'حدث خطأ أثناء تحميل ملف PDF.', 'danger');
      }
    };

    let activeTrainingAppId = null;
    const trAppModal = document.getElementById('trainingAppDetailsModal');

    window.openTrainingAppDetails = function (appId) {
      const apps = getDashTrainingApps();
      const a = apps.find(x => x.id === appId);
      if (!a || !trAppModal) return;
      activeTrainingAppId = appId;

      document.getElementById('trModalApplicantName').textContent = a.full_name || 'طلب تدريب';
      document.getElementById('trModalAppMeta').textContent = `${a.id} • ${formatIsoDateShort(a.created_at)}`;
      document.getElementById('trModalStatusSelect').value = a.status || 'new';
      document.getElementById('trModalAdminNotes').value = a.admin_notes || '';

      document.getElementById('trModalDetailsBody').innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; background:var(--field-bg); padding:16px; border-radius:16px; border:1px solid var(--line); font-size:.88rem;">
          <div><b>البريد:</b> <span style="direction:ltr; unicode-bidi:embed;">${escapeHtmlAttr(a.email)}</span></div>
          <div><b>الجوال:</b> <span style="direction:ltr; unicode-bidi:embed;">${escapeHtmlAttr(a.phone)}</span></div>
          <div><b>الجامعة:</b> ${escapeHtmlAttr(a.university)}</div>
          <div><b>التخصص:</b> ${escapeHtmlAttr(a.major)}</div>
          <div><b>المعدل التراكمي:</b> ${escapeHtmlAttr(a.gpa)}</div>
          <div><b>نوع التدريب:</b> ${escapeHtmlAttr(a.training_type)}</div>
          <div><b>تاريخ البداية:</b> ${escapeHtmlAttr(a.expected_start_date)}</div>
          <div><b>المدة:</b> ${escapeHtmlAttr(a.training_duration)}</div>
        </div>
        <div style="background:var(--field-bg); padding:14px 16px; border-radius:14px; border:1px solid var(--line);">
          <b style="font-size:.84rem;">ملاحظات المتقدم:</b>
          <p style="margin:6px 0 0; font-size:.88rem; color:var(--ink-soft); white-space:pre-wrap;">${escapeHtmlAttr(a.notes || 'لا توجد ملاحظات إضافية')}</p>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;" class="pt-dash-grid-auto">
          <div style="background:var(--field-bg); padding:14px; border-radius:14px; border:1px solid var(--line);">
            <div style="font-size:.82rem; font-weight:800; margin-bottom:8px;"><i class="fa-regular fa-file-pdf" style="color:var(--purple); margin-inline-end:6px;"></i>السيرة الذاتية (CV)</div>
            <div style="font-size:.76rem; color:var(--ink-soft); margin-bottom:10px; word-break:break-all;">${escapeHtmlAttr(a.cv_filename || 'cv.pdf')}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn-action" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'cv', false)" style="padding:6px 12px; font-size:.78rem;"><i class="fa-regular fa-eye"></i> فتح PDF</button>
              <button type="button" class="btn-action" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'cv', true)" style="padding:6px 12px; font-size:.78rem;"><i class="fa-solid fa-download"></i> تحميل</button>
            </div>
          </div>
          <div style="background:var(--field-bg); padding:14px; border-radius:14px; border:1px solid var(--line);">
            <div style="font-size:.82rem; font-weight:800; margin-bottom:8px;"><i class="fa-solid fa-building-columns" style="color:var(--mint); margin-inline-end:6px;"></i>خطاب التدريب من الجامعة</div>
            <div style="font-size:.76rem; color:var(--ink-soft); margin-bottom:10px; word-break:break-all;">${escapeHtmlAttr(a.letter_filename || 'letter.pdf')}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn-action" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'letter', false)" style="padding:6px 12px; font-size:.78rem;"><i class="fa-regular fa-eye"></i> فتح PDF</button>
              <button type="button" class="btn-action" onclick="openTrainingAppPdf('${escapeHtmlAttr(a.id)}', 'letter', true)" style="padding:6px 12px; font-size:.78rem;"><i class="fa-solid fa-download"></i> تحميل</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('trModalDeleteBtn').onclick = () => window.deleteTrainingApplicationItem(a.id);
      trAppModal.classList.add('open');
      trAppModal.style.display = 'flex';
    };

    function closeTrainingAppModal() {
      if (!trAppModal) return;
      trAppModal.classList.remove('open');
      trAppModal.style.display = 'none';
      activeTrainingAppId = null;
    }

    ['closeTrainingAppModalBtn', 'trModalCancelBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', closeTrainingAppModal);
    });

    const saveTrStatusBtn = document.getElementById('trModalSaveStatusBtn');
    if (saveTrStatusBtn) {
      saveTrStatusBtn.addEventListener('click', async () => {
        if (!activeTrainingAppId) return;
        const status = document.getElementById('trModalStatusSelect').value;
        const adminNotes = document.getElementById('trModalAdminNotes').value.trim();

        if (dashApiReady()) {
          try {
            await window.PrevenTechDashboardCloud.updateTrainingApplication(activeTrainingAppId, { status, admin_notes: adminNotes });
            closeTrainingAppModal();
            renderDashTrainingApps();
            showToast('تم حفظ الحالة ✅', 'تم تحديث حالة طلب التدريب في قاعدة البيانات.', 'success');
          } catch (err) {
            showToast('خطأ', err?.message || 'تعذر تحديث الحالة.', 'danger');
          }
        } else {
          const list = getDashTrainingApps().map(a => a.id === activeTrainingAppId ? { ...a, status, admin_notes: adminNotes } : a);
          localStorage.setItem(TRAINING_APPS_LOCAL_KEY, JSON.stringify(list));
          closeTrainingAppModal();
          renderDashTrainingApps();
          showToast('تم الحفظ ✅', 'تم تحديث حالة الطلب محلياً.', 'success');
        }
      });
    }

    window.deleteTrainingApplicationItem = function (appId) {
      showConfirm(
        'حذف طلب التدريب',
        'هل أنت متأكد من حذف هذا الطلب وملفاته نهائياً من قاعدة البيانات؟',
        async () => {
          if (dashApiReady()) {
            try {
              await window.PrevenTechDashboardCloud.deleteTrainingApplication(appId);
              closeTrainingAppModal();
              renderDashTrainingApps();
              showToast('تم الحذف 🗑️', 'تم حذف طلب التدريب ومرفقاته.', 'success');
            } catch (err) {
              showToast('خطأ', err?.message || 'تعذر حذف الطلب.', 'danger');
            }
          } else {
            const list = getDashTrainingApps().filter(a => a.id !== appId);
            localStorage.setItem(TRAINING_APPS_LOCAL_KEY, JSON.stringify(list));
            closeTrainingAppModal();
            renderDashTrainingApps();
            showToast('تم الحذف 🗑️', 'تم حذف الطلب محلياً.', 'success');
          }
        }
      );
    };

    // ---- Testimonials Management ----
    function formatTestimonialStatusBadge(t) {
      if (t.status === 'approved' && t.hidden) {
        return `<span class="pt-badge pt-badge-hidden"><i class="fa-regular fa-eye-slash"></i> مخفي مؤقتاً • Hidden</span>`;
      }
      if (t.status === 'approved') {
        return `<span class="pt-badge pt-badge-accepted"><i class="fa-solid fa-globe"></i> منشور بالموقع • Published</span>`;
      }
      if (t.status === 'rejected') {
        return `<span class="pt-badge pt-badge-rejected"><i class="fa-solid fa-ban"></i> مرفوض • Rejected</span>`;
      }
      return `<span class="pt-badge pt-badge-review"><i class="fa-regular fa-hourglass-half"></i> بانتظار المراجعة • Pending</span>`;
    }

    function renderDashTestimonials() {
      const items = getDashTestimonials();
      const pendingCnt = items.filter(t => t.status === 'pending').length;
      const pubCnt = items.filter(t => t.status === 'approved' && !t.hidden).length;
      const hidCnt = items.filter(t => t.status === 'approved' && !!t.hidden).length;
      const rejCnt = items.filter(t => t.status === 'rejected').length;

      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt('rvStatPending', pendingCnt);
      setTxt('rvStatPublished', pubCnt);
      setTxt('rvStatHidden', hidCnt);
      setTxt('rvStatRejected', rejCnt);

      const q = (document.getElementById('rvFilterSearch')?.value || '').trim().toLowerCase();
      const fStatus = (document.getElementById('rvFilterStatus')?.value || '').trim();

      const filtered = items.filter(t => {
        if (fStatus === 'pending' && t.status !== 'pending') return false;
        if (fStatus === 'published' && !(t.status === 'approved' && !t.hidden)) return false;
        if (fStatus === 'hidden' && !(t.status === 'approved' && !!t.hidden)) return false;
        if (fStatus === 'rejected' && t.status !== 'rejected') return false;
        if (q) {
          const hay = [t.full_name, t.training_type, t.comment].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const container = document.getElementById('testimonialsAdminList');
      if (!container) return;
      if (filtered.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:28px; color:var(--ink-soft);">لا توجد تقييمات مطابقة حتى الآن</div>`;
        return;
      }

      container.innerHTML = filtered.map((t, idx) => {
        const rating = Math.max(1, Math.min(5, parseInt(t.rating, 10) || 5));
        const starsHtml = '★'.repeat(rating) + '<span style="opacity:.25;">' + '★'.repeat(5 - rating) + '</span>';
        const isApproved = t.status === 'approved';
        const isHidden = !!t.hidden;
        return `
          <div class="pt-testimonial-admin-card">
            <div class="pt-testimonial-admin-head">
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <span style="font-size:.76rem; font-weight:800; color:var(--ink-soft); background:var(--card); padding:3px 9px; border-radius:8px; border:1px solid var(--line);">#${idx + 1}</span>
                <b style="font-size:1rem; color:var(--ink);">${escapeHtmlAttr(t.full_name)}</b>
                <span class="pt-badge pt-badge-new">${escapeHtmlAttr(t.training_type)}</span>
                <span class="pt-star-gold">${starsHtml}</span>
                ${formatTestimonialStatusBadge(t)}
              </div>
              <span style="font-size:.76rem; color:var(--ink-soft);"><i class="fa-regular fa-clock" style="margin-inline-end:5px;"></i>${formatIsoDateShort(t.created_at)}</span>
            </div>

            <p style="margin:0; font-size:.9rem; color:var(--ink-soft); line-height:1.65;">“${escapeHtmlAttr(t.comment)}”</p>
            ${t.survey ? `
              <details style="background:var(--card); border:1px solid var(--line); border-radius:12px; padding:10px 14px; font-size:.82rem;">
                <summary style="cursor:pointer; font-weight:700; color:var(--purple-deep);"><i class="fa-solid fa-clipboard-list" style="margin-inline-end:6px;"></i>تفاصيل استبيان التقييم الكامل (10 أسئلة)${t.anonymous ? ' • مجهول الهوية' : ''}</summary>
                <div style="margin-top:10px; display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px; color:var(--ink-soft);">
                  <div><b>1. التجربة العامة:</b> ${t.survey.q1_overall || '-'}/5</div>
                  <div><b>2. وضوح المهام:</b> ${t.survey.q2_clarity || '-'}/5</div>
                  <div><b>3. تعاون الفريق:</b> ${t.survey.q3_collaboration || '-'}/5</div>
                  <div><b>4. التوجيه والدعم:</b> ${t.survey.q4_mentorship || '-'}/5</div>
                  <div><b>5. تطوير المهارات:</b> ${t.survey.q5_skills || '-'}/5</div>
                  <div><b>10. التعاون مستقبلاً:</b> ${escapeHtmlAttr(t.survey.q10_future_collab || '-')}</div>
                </div>
                ${t.survey.q7_improvements ? `<div style="margin-top:8px;"><b>7. نقاط التحسين:</b> ${escapeHtmlAttr(t.survey.q7_improvements)}</div>` : ''}
                ${t.survey.q8_challenges ? `<div style="margin-top:6px;"><b>8. التحديات:</b> ${escapeHtmlAttr(t.survey.q8_challenges)}</div>` : ''}
                ${t.survey.q9_suggestions ? `<div style="margin-top:6px;"><b>9. الاقتراحات:</b> ${escapeHtmlAttr(t.survey.q9_suggestions)}</div>` : ''}
              </details>
            ` : ''}

            <div class="pt-testimonial-admin-actions">
              ${(!isApproved || isHidden) ? `<button type="button" class="btn-action" onclick="approveAndPublishTestimonial('${escapeHtmlAttr(t.id)}')" style="background:rgba(46,189,133,0.14); color:var(--success); border-color:rgba(46,189,133,0.35); padding:6px 12px; font-weight:700;"><i class="fa-solid fa-check"></i> اعتماد ونشر</button>` : ''}
              ${isApproved ? `<button type="button" class="btn-action" onclick="toggleHideTestimonial('${escapeHtmlAttr(t.id)}', ${isHidden ? 'false' : 'true'})" style="padding:6px 12px;"><i class="fa-regular ${isHidden ? 'fa-eye' : 'fa-eye-slash'}"></i> ${isHidden ? 'إظهار بالموقع' : 'إخفاء مؤقت'}</button>` : ''}
              ${t.status !== 'rejected' ? `<button type="button" class="btn-action" onclick="rejectTestimonial('${escapeHtmlAttr(t.id)}')" style="color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><i class="fa-solid fa-xmark"></i> رفض</button>` : ''}
              <button type="button" class="btn-action" onclick="openEditTestimonialModal('${escapeHtmlAttr(t.id)}')" style="color:var(--purple-deep); border-color:var(--purple); padding:6px 12px;"><i class="fa-regular fa-pen-to-square"></i> تعديل</button>
              <button type="button" class="btn-action" onclick="moveTestimonialOrder('${escapeHtmlAttr(t.id)}', -1)" title="تحريك لأعلى" style="padding:6px 10px;"><i class="fa-solid fa-chevron-up"></i></button>
              <button type="button" class="btn-action" onclick="moveTestimonialOrder('${escapeHtmlAttr(t.id)}', 1)" title="تحريك لأسفل" style="padding:6px 10px;"><i class="fa-solid fa-chevron-down"></i></button>
              <button type="button" class="btn-action" onclick="deleteTestimonialItem('${escapeHtmlAttr(t.id)}')" style="background:rgba(255,82,82,0.12); color:var(--danger); border-color:rgba(255,82,82,0.3); padding:6px 12px;"><i class="fa-regular fa-trash-can"></i> حذف</button>
            </div>
          </div>
        `;
      }).join('');
    }

    ['rvFilterSearch', 'rvFilterStatus'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', renderDashTestimonials);
        el.addEventListener('change', renderDashTestimonials);
      }
    });

    const refreshTestimonialsBtn = document.getElementById('refreshTestimonialsBtn');
    if (refreshTestimonialsBtn) {
      refreshTestimonialsBtn.addEventListener('click', () => {
        if (dashApiReady()) window.PrevenTechDashboardCloud.refresh(true);
        else renderDashTestimonials();
      });
    }

    const exportTestimonialsCsvBtn = document.getElementById('exportTestimonialsCsvBtn');
    if (exportTestimonialsCsvBtn) {
      exportTestimonialsCsvBtn.addEventListener('click', () => {
        const items = getDashTestimonials();
        if (!items.length) {
          showToast('لا توجد بيانات', 'لا توجد ردود أو تقييمات لتصديرها حالياً.', 'info');
          return;
        }
        const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const headers = ['ID', 'Name', 'Anonymous', 'Training Type', 'Avg Rating', 'Status', 'Hidden', 'Q1 Overall', 'Q2 Clarity', 'Q3 Collaboration', 'Q4 Mentorship', 'Q5 Skills', 'Q6 Liked Most', 'Q7 Improvements', 'Q8 Challenges', 'Q9 Suggestions', 'Q10 Future Collab', 'Created At'];
        const rows = items.map(t => {
          const s = t.survey || {};
          return [
            t.id, t.full_name, t.anonymous ? 'Yes' : 'No', t.training_type, t.rating, t.status, t.hidden ? 'Yes' : 'No',
            s.q1_overall || '', s.q2_clarity || '', s.q3_collaboration || '', s.q4_mentorship || '', s.q5_skills || '',
            t.comment || s.q6_liked_most || '', s.q7_improvements || '', s.q8_challenges || '', s.q9_suggestions || '',
            s.q10_future_collab || '', t.created_at || ''
          ].map(escCsv).join(',');
        });
        const csv = '\uFEFF' + [headers.map(escCsv).join(','), ...rows].join('\r\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `preventech_internship_feedback_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        showToast('تم التصدير', 'تم تحميل ملف CSV بجميع ردود الاستبيان.', 'success');
      });
    }

    async function patchDashTestimonial(id, patch, toastTitle, toastMsg) {
      if (dashApiReady()) {
        try {
          await window.PrevenTechDashboardCloud.updateTestimonial(id, patch);
          renderDashTestimonials();
          showToast(toastTitle, toastMsg, 'success');
        } catch (err) {
          showToast('خطأ', err?.message || 'تعذر تنفيذ الإجراء.', 'danger');
        }
      } else {
        const list = getDashTestimonials().map(t => t.id === id ? { ...t, ...patch } : t);
        localStorage.setItem(getDashTestimonialsKey(), JSON.stringify(list));
        syncLocalPublicTestimonialsMirror(list);
        renderDashTestimonials();
        showToast(toastTitle, toastMsg, 'success');
      }
    }

    window.approveAndPublishTestimonial = (id) =>
      patchDashTestimonial(id, { status: 'approved', hidden: false }, 'تم النشر بنجاح', 'أصبح التقييم ظاهراً الآن في الصفحة الرئيسية.');

    window.rejectTestimonial = (id) =>
      patchDashTestimonial(id, { status: 'rejected' }, 'تم الرفض', 'تم رفض التقييم ولن يظهر في الصفحة الرئيسية.');

    window.toggleHideTestimonial = (id, shouldHide) =>
      patchDashTestimonial(
        id,
        { hidden: !!shouldHide },
        shouldHide ? 'تم الإخفاء' : 'تم الإظهار',
        shouldHide ? 'تم إخفاء التقييم من الصفحة الرئيسية بدون حذفه.' : 'أصبح التقييم ظاهراً في الصفحة الرئيسية مجدداً.'
      );

    window.moveTestimonialOrder = async function (id, dir) {
      const items = getDashTestimonials().slice();
      const idx = items.findIndex(t => t.id === id);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= items.length) return;
      [items[idx], items[targetIdx]] = [items[targetIdx], items[idx]];
      items.forEach((t, i) => { t.sort_order = i + 1; });

      if (dashApiReady()) {
        try {
          await window.PrevenTechDashboardCloud.reorderTestimonials(items.map(t => t.id));
          renderDashTestimonials();
          showToast('تم تغيير الترتيب', 'تم حفظ ترتيب عرض التقييمات.', 'info');
        } catch (err) {
          showToast('خطأ', err?.message || 'تعذر حفظ الترتيب.', 'danger');
        }
      } else {
        localStorage.setItem(getDashTestimonialsKey(), JSON.stringify(items));
        syncLocalPublicTestimonialsMirror(items);
        renderDashTestimonials();
      }
    };

    window.deleteTestimonialItem = function (id) {
      showConfirm(
        'حذف التقييم',
        'هل أنت متأكد من حذف هذا التقييم نهائياً؟',
        async () => {
          if (dashApiReady()) {
            try {
              await window.PrevenTechDashboardCloud.deleteTestimonial(id);
              renderDashTestimonials();
              showToast('تم الحذف', 'تم حذف التقييم بنجاح.', 'success');
            } catch (err) {
              showToast('خطأ', err?.message || 'تعذر حذف التقييم.', 'danger');
            }
          } else {
            const list = getDashTestimonials().filter(t => t.id !== id);
            localStorage.setItem(getDashTestimonialsKey(), JSON.stringify(list));
            syncLocalPublicTestimonialsMirror(list);
            renderDashTestimonials();
            showToast('تم الحذف', 'تم حذف التقييم محلياً.', 'success');
          }
        }
      );
    };

    // Add / Edit Testimonial Modal
    let editingTestimonialId = null;
    const testimonialModal = document.getElementById('testimonialFormModal');
    const adminTestimonialForm = document.getElementById('adminTestimonialForm');

    function closeAdminTestimonialModal() {
      if (!testimonialModal) return;
      testimonialModal.classList.remove('open');
      testimonialModal.style.display = 'none';
      editingTestimonialId = null;
    }

    const openAddTestimonialBtn = document.getElementById('openAddTestimonialModalBtn');
    if (openAddTestimonialBtn && testimonialModal) {
      openAddTestimonialBtn.addEventListener('click', () => {
        editingTestimonialId = null;
        adminTestimonialForm?.reset();
        populateTrainingTypeSelects();
        document.getElementById('admRvRating').value = '5';
        document.getElementById('admRvStatus').value = 'approved';
        document.getElementById('admRvHidden').value = '0';
        testimonialModal.classList.add('open');
        testimonialModal.style.display = 'flex';
      });
    }

    window.openEditTestimonialModal = function (id) {
      const item = getDashTestimonials().find(t => t.id === id);
      if (!item || !testimonialModal) return;
      editingTestimonialId = id;
      populateTrainingTypeSelects(item.training_type || '');
      document.getElementById('admRvName').value = item.full_name || '';
      document.getElementById('admRvRating').value = String(item.rating || 5);
      document.getElementById('admRvStatus').value = item.status || 'pending';
      document.getElementById('admRvHidden').value = item.hidden ? '1' : '0';
      document.getElementById('admRvComment').value = item.comment || '';
      testimonialModal.classList.add('open');
      testimonialModal.style.display = 'flex';
    };

    ['closeTestimonialModalBtn', 'cancelAdminTestimonialBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', closeAdminTestimonialModal);
    });

    if (adminTestimonialForm) {
      adminTestimonialForm.addEventListener('submit', async () => {
        const fullName = document.getElementById('admRvName').value.trim();
        const typeSelect = document.getElementById('admRvType');
        const trainingType = typeSelect.value.trim();
        const trainingTypeId = typeSelect.selectedOptions?.[0]?.getAttribute('data-type-id') || '';
        const rating = parseInt(document.getElementById('admRvRating').value, 10) || 5;
        const status = document.getElementById('admRvStatus').value;
        const hidden = document.getElementById('admRvHidden').value === '1';
        const comment = document.getElementById('admRvComment').value.trim();

        if (!fullName || !trainingType || !comment) {
          showToast('حقول مطلوبة', 'أكمل اسم المتدرب ونوع التدريب والتعليق.', 'warning');
          return;
        }

        const payload = { full_name: fullName, training_type_id: trainingTypeId, training_type: trainingType, rating, status, hidden, comment };

        if (dashApiReady()) {
          try {
            if (editingTestimonialId) {
              await window.PrevenTechDashboardCloud.updateTestimonial(editingTestimonialId, payload);
            } else {
              await window.PrevenTechDashboardCloud.createTestimonial(payload);
            }
            closeAdminTestimonialModal();
            renderDashTestimonials();
            showToast('تم الحفظ ⭐', 'تم حفظ التقييم في قاعدة البيانات بنجاح.', 'success');
          } catch (err) {
            showToast('خطأ', err?.message || 'تعذر حفظ التقييم.', 'danger');
          }
        } else {
          const list = getDashTestimonials();
          if (editingTestimonialId) {
            const idx = list.findIndex(t => t.id === editingTestimonialId);
            if (idx >= 0) list[idx] = { ...list[idx], ...payload };
          } else {
            list.push({
              id: 'REV-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
              ...payload,
              sort_order: list.length + 1,
              source: 'admin',
              created_at: new Date().toISOString()
            });
          }
          localStorage.setItem(getDashTestimonialsKey(), JSON.stringify(list));
          syncLocalPublicTestimonialsMirror(list);
          closeAdminTestimonialModal();
          renderDashTestimonials();
          showToast('تم الحفظ', 'تم حفظ التقييم محلياً.', 'success');
        }
      });
    }

    renderDashTrainingConfig();
    renderDashTrainingApps();
    renderDashTestimonials();
    window.addEventListener('preventech:trainingremote', () => {
      renderDashTrainingConfig();
      renderDashTrainingApps();
      renderDashTestimonials();
    });
    window.addEventListener('storage', () => {
      renderDashTrainingConfig();
      renderDashTrainingApps();
      renderDashTestimonials();
    });