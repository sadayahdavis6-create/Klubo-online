/* mamaKlubo.com platform analytics.
   Records anonymous browser sessions and authenticated activity through a
   restricted Supabase RPC. No names, phone numbers, or email addresses are
   sent to analytics. */
(function () {
  "use strict";

  const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1cQH2bCW3YdS-fIksacosA_sm-U-v3e";
  const SESSION_KEY = "maklubo_analytics_session_v2";
  const SESSION_MAX_AGE = 30 * 60 * 1000;
  const HEARTBEAT_MS = 60 * 1000;

  let db = null;
  let lastEventAt = 0;

  function getSessionId() {
    try {
      const now = Date.now();
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (saved && saved.id && now - saved.lastSeen < SESSION_MAX_AGE) {
        saved.lastSeen = now;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved));
        return saved.id;
      }

      const id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, lastSeen: now }));
      return id;
    } catch (_) {
      return crypto.randomUUID();
    }
  }

  async function record(eventType) {
    if (!db || document.visibilityState !== "visible") return;
    const now = Date.now();
    if (eventType === "heartbeat" && now - lastEventAt < HEARTBEAT_MS - 5000) return;
    lastEventAt = now;

    try {
      const { error } = await db.rpc("maklubo_track_platform_view", {
        p_session_id: getSessionId(),
        p_page_path: location.pathname.slice(0, 500),
        p_event_type: eventType
      });
      if (error) console.warn("maKlubo analytics event was not recorded:", error.message);
    } catch (error) {
      console.warn("maKlubo analytics could not connect:", error);
    }
  }

  async function start() {
    if (!window.supabase || !window.supabase.createClient) {
      console.warn("maKlubo analytics: Supabase client library is not available.");
      return;
    }

    // Keep private admin traffic out of public platform visitor statistics.
    if (location.pathname.toLowerCase().endsWith("/admin.html")) return;

    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    await record("page_view");

    window.setInterval(() => {
      if (document.visibilityState === "visible") record("heartbeat");
    }, HEARTBEAT_MS);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") record("heartbeat");
    });

    window.addEventListener("pageshow", (event) => {
      if (event.persisted) record("page_view");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
