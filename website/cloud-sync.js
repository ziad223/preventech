(() => {
  "use strict";

  // استخدام نطاق الموقع الرسمي مباشرة (نفس الدومين بدون روابط خارجية).
  const API_BASE = "";

  const IS_LOCAL_PREVIEW =
    /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname) ||
    window.location.protocol === "file:";

  const OUTBOX_BOOKINGS_KEY = "preventech_outbox_bookings_v1";
  const OUTBOX_LEADS_KEY = "preventech_outbox_leads_v1";
  const TRAINING_CONFIG_KEY = "preventech_training_config_v1";
  const TESTIMONIALS_PUBLIC_KEY = "preventech_testimonials_public_v1";

  let flushing = false;
  let pendingFlush = false;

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

  function enqueueSubmission(type, record) {
    if (!record || !record.id) return;
    const outboxKey = type === "booking" ? OUTBOX_BOOKINGS_KEY : OUTBOX_LEADS_KEY;
    const queue = readArray(outboxKey);
    if (!queue.some(item => item?.id === record.id)) {
      queue.push(record);
      writeArray(outboxKey, queue);
    }
    if (apiReady()) {
      setTimeout(flushNewRecords, 0);
    }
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
      const [cmsRes, availabilityRes, trainingRes, testimonialsRes] = await Promise.all([
        request("/api/public/cms"),
        request("/api/public/availability"),
        request("/api/public/training-config").catch(() => null),
        request("/api/public/testimonials").catch(() => null)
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

      if (trainingRes && trainingRes.data) {
        localStorage.setItem(TRAINING_CONFIG_KEY, JSON.stringify(trainingRes.data));
      }

      if (testimonialsRes && Array.isArray(testimonialsRes.data)) {
        localStorage.setItem(TESTIMONIALS_PUBLIC_KEY, JSON.stringify(testimonialsRes.data));
      }

      // الكود الحالي في الموقع يستمع لهذا الحدث ويعيد رسم الـCMS والمواعيد.
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("preventech:trainingremote"));
    } catch (error) {
      console.error("[PrevenTech Cloud Sync] public settings:", error);
    }
  }

  async function flushCollection({
    outboxKey,
    endpoint
  }) {
    const queue = readArray(outboxKey);
    if (queue.length === 0) return;

    const sentIds = new Set();

    for (const item of queue) {
      if (!item?.id) continue;

      try {
        await request(endpoint, {
          method: "POST",
          body: JSON.stringify(item)
        });
        sentIds.add(item.id);
      } catch (error) {
        console.error(`[PrevenTech Cloud Sync] failed ${endpoint}:`, error);
      }
    }

    // Read fresh queue in case new items were enqueued while awaiting POSTs.
    const latest = readArray(outboxKey);
    const remaining = latest.filter(item => item?.id && !sentIds.has(item.id));
    writeArray(outboxKey, remaining);
  }

  async function flushNewRecords() {
    if (!apiReady()) return;
    if (flushing) {
      pendingFlush = true;
      return;
    }
    flushing = true;
    pendingFlush = false;

    try {
      await flushCollection({
        outboxKey: OUTBOX_BOOKINGS_KEY,
        endpoint: "/api/public/bookings"
      });

      await flushCollection({
        outboxKey: OUTBOX_LEADS_KEY,
        endpoint: "/api/public/leads"
      });
    } finally {
      flushing = false;
      if (pendingFlush) {
        pendingFlush = false;
        setTimeout(flushNewRecords, 0);
      }
    }
  }

  window.addEventListener("online", () => {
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

  async function submitTrainingApplication(formData) {
    if (!apiReady()) {
      throw new Error("LOCAL_PREVIEW");
    }
    const response = await fetch(API_BASE + "/api/public/training-applications", {
      method: "POST",
      body: formData
    });
    let payload = null;
    try { payload = await response.json(); } catch {}
    if (!response.ok || payload?.ok === false) {
      throw new Error(payload?.error || `HTTP ${response.status}`);
    }
    return payload;
  }

  async function submitTestimonial(data) {
    if (!apiReady()) {
      throw new Error("LOCAL_PREVIEW");
    }
    return request("/api/public/testimonials", {
      method: "POST",
      body: JSON.stringify(data)
    });
  }

  window.PrevenTechCloud = {
    refresh: refreshPublicSettings,
    flush: flushNewRecords,
    enqueueSubmission,
    submitTrainingApplication,
    submitTestimonial,
    isApiReady: apiReady
  };
})();
