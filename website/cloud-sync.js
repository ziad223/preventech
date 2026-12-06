(() => {
  "use strict";

  // استخدام نطاق الموقع الرسمي مباشرة (نفس الدومين بدون روابط خارجية).
  const API_BASE = "";

  const IS_LOCAL_PREVIEW =
    /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname) ||
    window.location.protocol === "file:";

  const INIT_KEY = "preventech_cloud_sync_initialized_v1";
  const SYNCED_BOOKINGS_KEY = "preventech_cloud_synced_bookings_v1";
  const SYNCED_LEADS_KEY = "preventech_cloud_synced_leads_v1";

  let flushing = false;

  function apiReady() {
    return !IS_LOCAL_PREVIEW && !API_BASE.includes("YOUR-WORKER");
  }

  function readArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeArray(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function initializeBaseline() {
    if (localStorage.getItem(INIT_KEY) === "1") return;

    // لا نرفع بيانات Local قديمة تلقائياً من الاختبارات السابقة.
    const existingBookingIds = readArray("preventech_bookings").map(v => v?.id).filter(Boolean);
    const existingLeadIds = readArray("preventech_leads").map(v => v?.id).filter(Boolean);

    writeArray(SYNCED_BOOKINGS_KEY, existingBookingIds);
    writeArray(SYNCED_LEADS_KEY, existingLeadIds);
    localStorage.setItem(INIT_KEY, "1");
  }

  async function request(path, options = {}) {
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });

    let payload = null;
    try { payload = await response.json(); } catch {}

    if (!response.ok || payload?.ok === false) {
      throw new Error(payload?.error || `HTTP ${response.status}`);
    }
    return payload;
  }

  async function refreshPublicSettings() {
    if (!apiReady()) return;

    try {
      const [cmsRes, availabilityRes] = await Promise.all([
        request("/api/public/cms"),
        request("/api/public/availability")
      ]);

      if (cmsRes.data === null || cmsRes.data === undefined) {
        localStorage.removeItem("preventech_cms_data");
      } else {
        localStorage.setItem("preventech_cms_data", JSON.stringify(cmsRes.data));
      }

      if (availabilityRes.data) {
        localStorage.setItem(
          "preventech_booking_availability",
          JSON.stringify(availabilityRes.data)
        );
      }

      // الكود الحالي في الموقع يستمع لهذا الحدث ويعيد رسم الـCMS والمواعيد.
      window.dispatchEvent(new Event("storage"));
    } catch (error) {
      console.error("[PrevenTech Cloud Sync] public settings:", error);
    }
  }

  async function flushCollection({
    storageKey,
    syncedKey,
    endpoint
  }) {
    const items = readArray(storageKey);
    const synced = new Set(readArray(syncedKey));

    for (const item of items) {
      if (!item?.id || synced.has(item.id)) continue;

      try {
        await request(endpoint, {
          method: "POST",
          body: JSON.stringify(item)
        });

        synced.add(item.id);
        writeArray(syncedKey, [...synced]);
      } catch (error) {
        console.error(`[PrevenTech Cloud Sync] failed ${endpoint}:`, error);
      }
    }
  }

  async function flushNewRecords() {
    if (!apiReady() || flushing) return;
    flushing = true;

    try {
      await flushCollection({
        storageKey: "preventech_bookings",
        syncedKey: SYNCED_BOOKINGS_KEY,
        endpoint: "/api/public/bookings"
      });

      await flushCollection({
        storageKey: "preventech_leads",
        syncedKey: SYNCED_LEADS_KEY,
        endpoint: "/api/public/leads"
      });
    } finally {
      flushing = false;
    }
  }

  initializeBaseline();

  window.addEventListener("storage", () => {
    // الكود الحالي يعمل window.dispatchEvent(new Event('storage'))
    // بعد الحجز أو إرسال نموذج التواصل.
    setTimeout(flushNewRecords, 0);
  });

  if (apiReady()) {
    refreshPublicSettings();
    flushNewRecords();

    // تحديث محتوى الموقع والمواعيد من الداشبورد بدون إعادة Deploy.
    setInterval(refreshPublicSettings, 60_000);
  } else {
    console.warn(
      "[PrevenTech Cloud Sync] ضع رابط Worker الحقيقي داخل cloud-sync.js"
    );
  }

  window.PrevenTechCloud = {
    refresh: refreshPublicSettings,
    flush: flushNewRecords
  };
})();
