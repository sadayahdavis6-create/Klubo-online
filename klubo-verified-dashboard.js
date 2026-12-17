/* Klubo Verified status for the signed-in seller.
   Reads only the seller's own promotion; RLS enforces ownership. */
(() => {
  const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1cQH2bCW3YdS-fIksacosA_sm-U-v3e";

  function show(message, color = "#64748b") {
    const target = document.getElementById("verifiedPromotionStatus");
    if (!target) return;
    target.textContent = message;
    target.style.color = color;
  }

  function formatDate(value) {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Not available" :
      date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  async function loadVerifiedStatus() {
    const target = document.getElementById("verifiedPromotionStatus");
    if (!target || !window.supabase?.createClient) return;

    show("Checking your promotion status...");
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    try {
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData?.session?.user;
      if (!user) {
        show("Please sign in to view your Klubo Verified status.");
        return;
      }

      const { data, error } = await db
        .from("seller_visibility_boosts")
        .select("plan,status,starts_at,ends_at,created_at")
        .eq("seller_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      if (error) throw error;

      const promotion = data?.[0];
      if (!promotion) {
        show("No active Klubo Verified promotion yet. Choose a plan to promote your products.");
        return;
      }

      const endTime = promotion.ends_at ? new Date(promotion.ends_at).getTime() : 0;
      const isActive = promotion.status === "active" && endTime > Date.now();
      const planName = promotion.plan === "yearly" ? "Yearly ($120 USD)" :
        promotion.plan === "monthly" ? "Monthly ($10 USD)" :
        String(promotion.plan || "Promotion");

      if (isActive) {
        show("ACTIVE · " + planName + " · Expires " + formatDate(promotion.ends_at) +
          ". Your promoted products can receive priority placement.", "#087e83");
      } else if (promotion.status === "expired" || (endTime && endTime <= Date.now())) {
        show("EXPIRED · " + planName + " · Ended " + formatDate(promotion.ends_at) +
          ". Renew to receive priority placement again.", "#a64b13");
      } else {
        show("Status: " + String(promotion.status || "Not active") +
          " · " + planName + ". Promotion begins only after payment is verified.", "#64748b");
      }
    } catch (error) {
      console.error("Klubo Verified status error:", error);
      show("We couldn't load your promotion status. Please refresh the dashboard.", "#b42318");
    }
  }

  document.addEventListener("DOMContentLoaded", loadVerifiedStatus);
})();