
const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  let selectedPlan = "";
  let selectedMethod = "";

  function showOnly(stepId) {
    ["stepPlan", "stepMethod", "stepMobileMoney", "stepCard",
     "stepConfirm", "stepResult"].forEach(id => {
      const el = $(id);
      if (el) el.hidden = id !== stepId;
    });
  }

  function updateAmount() {
    const amount = selectedPlan === "yearly" ? 100 : 17;

    if ($("summaryPlan"))
      $("summaryPlan").textContent =
        selectedPlan === "yearly" ? "Yearly Plan" : "Monthly Plan";

    if ($("summarySubtotal"))
      $("summarySubtotal").textContent = "$" + amount + ".00";

    if ($("summaryTotal"))
      $("summaryTotal").textContent = "$" + amount + ".00";

    if ($("summaryAmount"))
      $("summaryAmount").textContent = "$" + amount + ".00";
  }

  // Selecting a plan immediately opens payment methods
  document.querySelectorAll('input[name="subscriptionPlan"]').forEach(input => {
    input.addEventListener("change", () => {
      selectedPlan = input.value;
      updateAmount();
      showOnly("stepMethod");
    });
  });

  // If the plan is represented by clickable cards
  document.querySelectorAll("[data-plan]").forEach(card => {
    card.addEventListener("click", () => {
      selectedPlan = card.dataset.plan;
      updateAmount();
      showOnly("stepMethod");
    });
  });

  // Choose payment method
  document.querySelectorAll(".pay-option").forEach(button => {
    button.addEventListener("click", () => {
      selectedMethod = button.dataset.method;

      if (selectedMethod === "mobile_money") {
        showOnly("stepMobileMoney");
      }

      if (selectedMethod === "credit_debit_card") {
        showOnly("stepCard");
      }
    });
  });

  // Back buttons
  document.querySelectorAll("[data-back]").forEach(button => {
    button.addEventListener("click", () => {
      showOnly(button.dataset.back);
    });
  });

  // Mobile Money continue
  $("continueMobileMoney")?.addEventListener("click", () => {
    const provider = document.querySelector(
      'input[name="mobileProvider"]:checked'
    );
    const phone = $("mobileMoneyNumber")?.value.trim();

    if (!provider) {
      alert("Choose Orange Money or Lonestar MTN.");
      return;
    }

    if (!phone || phone.length < 7) {
      alert("Enter your mobile money number.");
      $("mobileMoneyNumber")?.focus();
      return;
    }

    alert(
      "Mobile Money selected. Payment initiation will be enabled when the secure gateway is connected."
    );
  });

  // Card checkout
  $("continueCard")?.addEventListener("click", () => {
    alert(
      "Card checkout will open through a secure payment provider once the gateway is connected. Do not enter card details on this website yet."
    );
  });

  // Keep checkout initially on plan selection
  showOnly("stepPlan");
});
