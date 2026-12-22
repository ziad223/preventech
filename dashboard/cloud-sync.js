(() => {
  "use strict";

  // استخدام نطاق الموقع الرسمي مباشرة (نفس الدومين بدون روابط خارجية).
  const API_BASE = "";
  const ADMIN_KEY_STORAGE = "preventech_admin_api_key_v1";

  const IS_LOCAL_PREVIEW =
    /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname) ||
    window.location.protocol === "file:";

  let suppressLocalChange = false;
  let syncing = false;
  let pendingPush = false;
  let promptDismissed = false;
  let pendingKeyPromise = null;

  function publishApiStatus(status) {
    window.PrevenTechApiStatus = status;
    window.dispatchEvent(new CustomEvent("preventech:apistatus", { detail: status }));
  }

  let snapshots = {
    bookings: [],
    leads: [],
    cms: null,
    availability: null
  };

  function apiReady() {
    return !IS_LOCAL_PREVIEW && !API_BASE.includes("YOUR-WORKER");
  }

  function askAdminKeyModal() {
    if (pendingKeyPromise) return pendingKeyPromise;

    pendingKeyPromise = new Promise((resolve) => {
      const existing = document.getElementById("ptAdminAuthModal");
      if (existing) existing.remove();

      const isAr = document.body?.classList?.contains("lang-ar") ?? true;
      const modal = document.createElement("div");
      modal.id = "ptAdminAuthModal";
      modal.className = "modal-overlay open";
      modal.style.cssText = "z-index:999999; display:flex;";

      modal.innerHTML = `
        <div class="modal-card" style="max-width:440px; padding:28px; gap:16px;">
          <div class="modal-head" style="padding-bottom:12px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:40px; height:40px; border-radius:12px; background:var(--grad-soft); border:1px solid var(--purple); display:flex; align-items:center; justify-content:center; font-size:1.2rem;">🔑</div>
              <div>
                <h3 style="margin:0; font-size:1.1rem; font-weight:800;">${isAr ? "تفعيل مزامنة لوحة التحكم" : "Connect Dashboard Sync"}</h3>
                <span style="font-size:.76rem; color:var(--ink-soft);">${isAr ? "يُحفظ في هذا المتصفح تلقائياً" : "Saved automatically in this browser"}</span>
              </div>
            </div>
          </div>
          <form id="ptAdminAuthForm" style="display:flex; flex-direction:column; gap:14px;">
            <div>
              <label style="font-size:.82rem; font-weight:700; color:var(--ink-soft);">Admin API Key</label>
              <input id="ptAdminKeyInput" type="password" autocomplete="current-password" placeholder="${isAr ? "أدخل مفتاح الأدمن..." : "Enter Admin API Key..."}"
                style="width:100%; padding:11px 14px; border-radius:12px; border:1px solid var(--line); background:var(--field-bg); color:var(--ink); margin-top:6px;">
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px;">
              <button type="button" id="ptAdminKeyCancel" class="btn-action" style="padding:9px 18px; border-radius:12px; font-weight:700;">
                ${isAr ? "لاحقاً" : "Later"}
              </button>
              <button type="submit" class="btn-primary" style="padding:9px 22px;">
                ${isAr ? "تأكيد وحفظ" : "Connect"}
              </button>
            </div>
          </form>
        </div>
      `;

      document.body.appendChild(modal);
      const input = document.getElementById("ptAdminKeyInput");
      const form = document.getElementById("ptAdminAuthForm");
      const cancelBtn = document.getElementById("ptAdminKeyCancel");
      setTimeout(() => input?.focus(), 60);

      const finish = (val) => {
        modal.remove();
        pendingKeyPromise = null;
        resolve(val);
      };

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const key = (input?.value || "").trim();
        if (!key) {
          input?.focus();
          return;
        }
        localStorage.setItem(ADMIN_KEY_STORAGE, key);
        finish(key);
      });

      cancelBtn.addEventListener("click", () => {
        promptDismissed = true;
        finish(null);
      });
    });

    return pendingKeyPromise;
  }

  async function getAdminKey(interactive = true) {
    const key = localStorage.getItem(ADMIN_KEY_STORAGE);
    if (key) return key;
    if (!interactive || promptDismissed) return null;
    return askAdminKeyModal();
  }

  async function request(path, options = {}, admin = false, interactive = true) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (admin) {
      const key = await getAdminKey(interactive);
      if (!key) {
        const err = new Error("Admin API Key is required");
        err.code = "AUTH_REQUIRED";
        throw err;
      }
      headers.Authorization = `Bearer ${key}`;
    }

    const response = await fetch(API_BASE + path, {
      ...options,
      headers
    });

    let payload = null;
    try { payload = await response.json(); } catch {}

    if (!response.ok || payload?.ok === false) {
      if (response.status === 401) {
        localStorage.removeItem(ADMIN_KEY_STORAGE);
        const err = new Error(payload?.error || "Unauthorized");
        err.code = "AUTH_REQUIRED";
        throw err;
      }
      throw new Error(payload?.error || `HTTP ${response.status}`);
    }
    return payload;
  }

  function parseStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function ids(items) {
    return new Set((Array.isArray(items) ? items : []).map(v => v?.id).filter(Boolean));
  }

  function sameJson(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function renderEmptyStateIfNeeded(bookings, leads) {
    if (Array.isArray(bookings) && bookings.length === 0) {
      const idsToClear = [
        "overviewBookingsTableBody",
        "consultationsBookingsTableBody"
      ];

      idsToClear.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.innerHTML = `
            <tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-soft);">
              لا توجد حجوزات حقيقية حتى الآن
            </td></tr>`;
        }
      });

      ["dashBookingsCount", "consultationsTotalCount", "consultationsConfirmedCount"]
        .forEach(id => {
          const el = document.getElementById(id);
          if (el) el.textContent = "0";
        });
    }

      if (Array.isArray(leads) && leads.length === 0) {
      ["overviewLeadsTableBody", "leadsTableBody"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.innerHTML = `
            <tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-soft);">
              لا توجد رسائل أو استفسارات حقيقية حتى الآن
            </td></tr>`;
        }
      });
    }
  }

  async function pullRemote(interactive = false) {
    if (!apiReady() || syncing) return;
    syncing = true;
    if (interactive) promptDismissed = false;

    const t0 = performance.now();
    try {
      const [cmsRes, availabilityRes] = await Promise.all([
        request("/api/public/cms"),
        request("/api/public/availability")
      ]);
      const publicLatencyMs = Math.max(1, Math.round(performance.now() - t0));

      let bookings = parseStorage("preventech_bookings", []);
      let leads = parseStorage("preventech_leads", []);
      let trainingConfig = null;
      let trainingApps = [];
      let testimonials = [];
      let adminState = "online";

      try {
        const key = await getAdminKey(interactive);
        if (!key) {
          const err = new Error("Admin API Key is required");
          err.code = "AUTH_REQUIRED";
          throw err;
        }
        const [bookingsRes, leadsRes, trCfgRes, trAppsRes, revRes] = await Promise.all([
          request("/api/admin/bookings?limit=500", {}, true, false),
          request("/api/admin/leads?limit=500", {}, true, false),
          request("/api/admin/training-config", {}, true, false).catch((e) => { console.error("[Training Config Sync]", e); return null; }),
          request("/api/admin/training-applications", {}, true, false).catch((e) => { console.error("[Training Apps Sync]", e); return null; }),
          request("/api/admin/testimonials", {}, true, false).catch((e) => { console.error("[Testimonials Sync]", e); return null; })
        ]);
        bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
        leads = Array.isArray(leadsRes.data) ? leadsRes.data : [];
        trainingConfig = trCfgRes?.data ?? null;
        trainingApps = Array.isArray(trAppsRes?.data) ? trAppsRes.data : [];
        testimonials = Array.isArray(revRes?.data) ? revRes.data : [];
      } catch (adminErr) {
        if (adminErr?.code === "AUTH_REQUIRED") {
          adminState = "auth_required";
          bookings = [];
          leads = [];
          trainingApps = [];
          testimonials = [];
        } else {
          throw adminErr;
        }
      }

      const cms = cmsRes.data ?? null;
      const availability = availabilityRes.data ?? null;

      snapshots = {
        bookings: structuredClone(bookings),
        leads: structuredClone(leads),
        cms: structuredClone(cms),
        availability: structuredClone(availability)
      };

      if (adminState === "online") {
        window.__ptLiveTraining = {
          loaded: true,
          config: trainingConfig,
          apps: trainingApps,
          testimonials: testimonials
        };
      }

      suppressLocalChange = true;
      try {
        try { localStorage.setItem("preventech_bookings", JSON.stringify(bookings)); } catch {}
        try { localStorage.setItem("preventech_leads", JSON.stringify(leads)); } catch {}

        try {
          if (cms === null) {
            localStorage.removeItem("preventech_cms_data");
          } else {
            localStorage.setItem("preventech_cms_data", JSON.stringify(cms));
          }
        } catch {}

        try {
          if (availability) {
            localStorage.setItem(
              "preventech_booking_availability",
              JSON.stringify(availability)
            );
          }
        } catch {}

        try {
          if (trainingConfig) {
            localStorage.setItem("preventech_training_config_v1", JSON.stringify(trainingConfig));
          }
          if (adminState === "online") {
            localStorage.setItem("preventech_training_apps_admin_v1", JSON.stringify(trainingApps));
            localStorage.setItem("preventech_testimonials_admin_v1", JSON.stringify(testimonials));
          }
        } catch {}

        // الداشبورد الحالية تستخدم Event storage لإعادة الرسم.
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("preventech:cmsremote"));
        window.dispatchEvent(new Event("preventech:trainingremote"));
      } finally {
        suppressLocalChange = false;
      }

      setTimeout(() => renderEmptyStateIfNeeded(bookings, leads), 0);
      publishApiStatus({
        state: adminState,
        latencyMs: publicLatencyMs,
        lastSync: new Date().toISOString()
      });
    } catch (error) {
      console.error("[PrevenTech Dashboard Sync] pull:", error);
      publishApiStatus({
        state: "offline",
        latencyMs: null,
        lastSync: null,
        error: error?.message || "Sync failed"
      });
    } finally {
      syncing = false;
      if (pendingPush) {
        pendingPush = false;
        setTimeout(() => pushLocalChanges(), 50);
      }
    }
  }

  async function pushLocalChanges() {
    if (!apiReady() || suppressLocalChange) return;
    if (syncing) {
      pendingPush = true;
      return;
    }
    syncing = true;
    pendingPush = false;

    try {
      const localBookings = parseStorage("preventech_bookings", []);
      const localLeads = parseStorage("preventech_leads", []);
      const localCms = parseStorage("preventech_cms_data", null);
      const localAvailability = parseStorage("preventech_booking_availability", null);

      // DELETE bookings
      const localBookingIds = ids(localBookings);
      for (const old of snapshots.bookings) {
        if (old?.id && !localBookingIds.has(old.id)) {
          await request(
            `/api/admin/bookings/${encodeURIComponent(old.id)}`,
            { method: "DELETE" },
            true
          );
        }
      }

      // DELETE leads
      const localLeadIds = ids(localLeads);
      for (const old of snapshots.leads) {
        if (old?.id && !localLeadIds.has(old.id)) {
          await request(
            `/api/admin/leads/${encodeURIComponent(old.id)}`,
            { method: "DELETE" },
            true
          );
        }
      }

      // CMS update/reset
      if (!sameJson(localCms, snapshots.cms)) {
        await request(
          "/api/admin/cms",
          { method: "PUT", body: JSON.stringify(localCms) },
          true
        );
      }

      // Booking availability update
      if (localAvailability && !sameJson(localAvailability, snapshots.availability)) {
        await request(
          "/api/admin/availability",
          { method: "PUT", body: JSON.stringify(localAvailability) },
          true
        );
      }

      snapshots = {
        bookings: structuredClone(localBookings),
        leads: structuredClone(localLeads),
        cms: structuredClone(localCms),
        availability: structuredClone(localAvailability)
      };
    } catch (error) {
      console.error("[PrevenTech Dashboard Sync] push:", error);
    } finally {
      syncing = false;
      if (pendingPush) {
        pendingPush = false;
        setTimeout(() => pushLocalChanges(), 50);
      }
    }
  }

  window.addEventListener("storage", () => {
    if (suppressLocalChange) return;
    setTimeout(pushLocalChanges, 0);
  });

  if (apiReady()) {
    pullRemote(true);

    // استلام حجوزات ورسائل جديدة من زوار الموقع.
    setInterval(() => pullRemote(false), 15_000);
  } else if (IS_LOCAL_PREVIEW) {
    publishApiStatus({ state: "local", latencyMs: null, lastSync: null });
  } else {
    console.warn(
      "[PrevenTech Dashboard Sync] ضع رابط Worker الحقيقي داخل cloud-sync.js"
    );
  }

  async function fetchTrainingPdfBlob(appId, docType) {
    const key = await getAdminKey(true);
    if (!key) {
      const err = new Error("Admin API Key is required");
      err.code = "AUTH_REQUIRED";
      throw err;
    }
    const url = `${API_BASE}/api/admin/training-applications/${encodeURIComponent(appId)}/file?doc=${encodeURIComponent(docType || "cv")}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${key}` }
    });
    if (!response.ok) {
      let msg = `HTTP ${response.status}`;
      try {
        const j = await response.json();
        if (j?.error) msg = j.error;
      } catch {}
      throw new Error(msg);
    }
    return response.blob();
  }

  window.PrevenTechDashboardCloud = {
    refresh: (interactive = true) => pullRemote(interactive),
    sync: pushLocalChanges,
    isApiReady: apiReady,
    saveTrainingConfig: async (cfg) => {
      const res = await request("/api/admin/training-config", { method: "PUT", body: JSON.stringify(cfg) }, true, true);
      if (res?.data) {
        if (!window.__ptLiveTraining) window.__ptLiveTraining = { loaded: true, apps: [], testimonials: [] };
        window.__ptLiveTraining.config = res.data;
        try { localStorage.setItem("preventech_training_config_v1", JSON.stringify(res.data)); } catch {}
      }
      return res?.data;
    },
    updateTrainingApplication: async (id, patch) => {
      const res = await request(`/api/admin/training-applications/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }, true, true);
      await pullRemote(false);
      return res?.data;
    },
    deleteTrainingApplication: async (id) => {
      await request(`/api/admin/training-applications/${encodeURIComponent(id)}`, { method: "DELETE" }, true, true);
      await pullRemote(false);
    },
    fetchTrainingPdfBlob,
    createTestimonial: async (item) => {
      const res = await request("/api/admin/testimonials", { method: "POST", body: JSON.stringify(item) }, true, true);
      await pullRemote(false);
      return res?.data;
    },
    updateTestimonial: async (id, patch) => {
      const res = await request(`/api/admin/testimonials/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }, true, true);
      await pullRemote(false);
      return res?.data;
    },
    reorderTestimonials: async (idsList) => {
      const res = await request("/api/admin/testimonials/reorder", { method: "PUT", body: JSON.stringify({ ids: idsList }) }, true, true);
      await pullRemote(false);
      return res?.data;
    },
    deleteTestimonial: async (id) => {
      await request(`/api/admin/testimonials/${encodeURIComponent(id)}`, { method: "DELETE" }, true, true);
      await pullRemote(false);
    },
    logoutApi: () => {
      localStorage.removeItem(ADMIN_KEY_STORAGE);
      location.reload();
    }
  };
})();
