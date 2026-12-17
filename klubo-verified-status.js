/* Klubo Verified status card for the signed-in seller. */
(() => {
  const statusElement = document.getElementById("verifiedPromotionStatus");
  if (!statusElement) return;

  const supabaseUrl = "https://jvvikokdhjzhqvjvppig.supabase.co";
  const publishableKey = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";
  const client = window.supabase.createClient(supabaseUrl, publishableKey);

  const formatDate = value => {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Not available" :
      date.toLocaleString("en-US", {month:"short",day:"numeric",year:"numeric"});
  };

  async function loadVerifiedStatus() {
    statusElement.textContent = "Loading your promotion status…";
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError || !sessionData.session) {
      statusElement.textContent = "Sign in to view your Klubo Verified status.";
      return;
    }

    const { data, error } = await client
      .from("seller_visibility_boosts")
      .select("plan,status,starts_at,ends_at,created_at")
      .eq("seller_id", sessionData.session.user.id)
      .order("created_at", {ascending:false})
      .limit(10);

    if (error) {
      console.error("Klubo Verified status error:", error);
      statusElement.textContent = "We could not load your promotion status right now. Please refresh and try again.";
      return;
    }

    const now = Date.now();
    const records = data || [];
    const active = records.find(item =>
      item.status === "active" &&
      (!item.starts_at || new Date(item.starts_at).getTime() <= now) &&
      item.ends_at && new Date(item.ends_at).getTime() > now
    );

    if (active) {
      const plan = active.plan === "yearly" ? "Yearly ($120 USD)" :
        active.plan === "monthly" ? "Monthly ($10 USD)" : active.plan;
      statusElement.innerHTML =
        '<strong style="color:#087e83">✓ Promotion active</strong><br>' +
        'Plan: ' + plan + '<br>' +
        'Expires: ' + formatDate(active.ends_at) + '<br>' +
        '<span style="font-size:13px;color:#64748b">Your eligible products can receive priority visibility while this promotion is active.</span>';
      return;
    }

    const latest = records[0];
    if (latest && latest.status === "active" && latest.ends_at &&
        new Date(latest.ends_at).getTime() <= now) {
      statusElement.textContent = "Your previous promotion has expired. Choose a plan to promote your products again.";
    } else if (latest && ["pending","awaiting_provider","initiated"].includes(latest.status)) {
      statusElement.textContent = "A promotion payment is awaiting provider confirmation. Your promotion will start only after payment is verified.";
    } else {
      statusElement.textContent = "No active Klubo Verified promotion. Choose a monthly or yearly plan to get started.";
    }
  }

  loadVerifiedStatus();
})();
