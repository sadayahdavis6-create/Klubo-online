/* Klubo Online platform traffic tracking.
   Uses a random browser session ID, not cookies containing personal details.
   Sends only page path, session ID, and authenticated user ID when available. */
(function () {
  "use strict";

  const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1cQH2bCW3YdS-fIksacosA_sm-U-v3e";
  const SESSION_KEY = "klubo_analytics_session_v1";
  const SESSION_MAX_AGE = 30 * 60 * 1000;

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

  async function trackEvent(eventType) {
    if (!window.supabase || !window.supabase.createClient) return;
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data } = await db.auth.getSession();
    const userId = data?.session?.user?.id || null;
    const { error } = await db.from("platform_page_views").insert({
      session_id: getSessionId(),
      user_id: userId,
      page_path: location.pathname,
      event_type: eventType
    });
    if (error) console.warn("Klubo analytics event was not recorded:", error.message);
  }

  function startTracking() {
    trackEvent("page_view");
    // Record a lightweight heartbeat while the tab is visible. This lets the
    // admin dashboard count visitors who stay on one page without navigating.
    window.setInterval(() => {
      if (document.visibilityState === "visible") trackEvent("heartbeat");
    }, 60 * 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") trackEvent("heartbeat");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startTracking, { once: true });
  } else {
    startTracking();
  }
})();
