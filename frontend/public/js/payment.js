const paypalButtonsContainer = document.getElementById("paypal-button-container");
const cardFieldsWrapper = document.getElementById("card-fields-wrapper");
const cardPayBtn = document.getElementById("card-pay-btn");
const payBtn = document.getElementById("payBtn");

const cardRadio = document.getElementById("cardMethod");
const paypalRadio = document.getElementById("paypalMethod");
const demoRadio = document.getElementById("demoMethod");
const demoMethodWrapper = document.getElementById("demoMethodWrapper");
const paymentMethods = document.querySelectorAll(".payment-method");
let currentInvestmentId = "";

function showError(msg) {
  const errorEl = document.getElementById("error");
  if (errorEl) {
    errorEl.textContent = msg;
    errorEl.style.display = "block";
  }
}

function hideError() {
  const errorEl = document.getElementById("error");
  if (errorEl) {
    errorEl.style.display = "none";
  }
}

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString("he-IL")} ₪`;
}

function syncPaymentMethodSelection() {
  paymentMethods.forEach((method) => {
    method.addEventListener("click", () => {
      const input = method.querySelector('input[type="radio"]');
      if (!input || input.disabled) return;

      input.checked = true;
      togglePaymentMethodUI();
    });
  });
}

function togglePaymentMethodUI() {
  const isCard = !!cardRadio?.checked;
  const isPaypal = !!paypalRadio?.checked;
  const isDemo = !!demoRadio?.checked;

  if (cardFieldsWrapper) {
    cardFieldsWrapper.style.display = isCard ? "block" : "none";
  }

  if (paypalButtonsContainer) {
    paypalButtonsContainer.style.display = isPaypal ? "block" : "none";
  }

  if (payBtn) {
    payBtn.style.display = isDemo ? "block" : "none";
    payBtn.textContent = isDemo ? "אשר השקעת דמו" : "אשר תשלום";
    payBtn.disabled = false;
  }

  paymentMethods.forEach((item) => item.classList.remove("selected"));
  if (isCard) {
    document.querySelector('.payment-method[data-method="card"]')?.classList.add("selected");
  }
  if (isPaypal) {
    document.querySelector('.payment-method[data-method="paypal"]')?.classList.add("selected");
  }
  if (isDemo) {
    document.querySelector('.payment-method[data-method="demo"]')?.classList.add("selected");
  }
}

async function createPayPalOrder(investmentId, amount) {
  const res = await fetch("/api/payments/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ investmentId, amount }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to create order");
  return data.orderID;
}

async function capturePayPalOrder(orderID, investmentId) {
  const res = await fetch("/api/payments/capture-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ orderID, investmentId }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to capture order");
  return data;
}

async function confirmDemoPayment(investmentId) {
  const res = await fetch("/api/payments/demo-confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ investmentId }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || "Failed to confirm demo payment");
  }

  return data;
}

document.getElementById("backBtn")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.history.back();
});

(async function initPayment() {
  try {
    const params = new URLSearchParams(window.location.search);
    const investmentId = params.get("investmentId");
    if (!investmentId) throw new Error("Missing investmentId");
    currentInvestmentId = investmentId;

    const invRes = await fetch(`/api/investments/${investmentId}`, {
      credentials: "include",
    });
    const investmentJson = await invRes.json();
    if (!invRes.ok) throw new Error(investmentJson.error || investmentJson.message || "Failed to load investment");

    const investment = investmentJson.data || investmentJson;
    const amount = Number(investment.amount || 0);
    const fee = Number(investment.fee || 0);
    const total = Number(investment.totalCharged || investment.total || amount + fee);

    document.getElementById("amount").textContent = formatMoney(amount);
    document.getElementById("fee").textContent = formatMoney(fee);
    document.getElementById("total").textContent = formatMoney(total);

    const meRes = await fetch("/api/auth/me", {
      credentials: "include",
    });
    const meData = await meRes.json().catch(() => ({}));
    const canUseDemo = Boolean(meData?.loggedIn && meData?.isAdmin);

    if (demoMethodWrapper) {
      demoMethodWrapper.hidden = !canUseDemo;
    }

    if (!canUseDemo && demoRadio?.checked) {
      cardRadio.checked = true;
    }

    syncPaymentMethodSelection();

    if (window.paypal?.Buttons) {
      window.paypal.Buttons({
        async createOrder() {
          return createPayPalOrder(investmentId, amount);
        },
        async onApprove(data) {
          const capture = await capturePayPalOrder(data.orderID, investmentId);
          window.location.href = `/contract.html?contractId=${capture.contractId}`;
        },
        onCancel() {
          console.log("PayPal payment cancelled by user");
        },
        onError(err) {
          console.error("PayPal button error:", err);
          alert("אירעה שגיאה בתשלום דרך PayPal.");
        },
      }).render("#paypal-button-container");
    } else {
      console.warn("PayPal Buttons SDK not loaded");
    }

    if (window.paypal?.CardFields) {
      const cardField = window.paypal.CardFields({
        createOrder: () => createPayPalOrder(investmentId, amount),
        async onApprove(data) {
          const capture = await capturePayPalOrder(data.orderID, investmentId);
          window.location.href = `/contract.html?contractId=${capture.contractId}`;
        },
        onError(err) {
          console.error("CardFields error:", err);
          alert("אירעה שגיאה בתשלום בכרטיס.");
        },
        style: {
          input: {
            color: "#1f2937",
            "font-size": "16px",
          },
          ".invalid": {
            color: "#dc2626",
          },
        },
      });

      if (cardField.isEligible()) {
        const numberField = cardField.NumberField();
        const cvvField = cardField.CVVField();
        const expiryField = cardField.ExpiryField();

        await numberField.render("#card-number-field-container");
        await cvvField.render("#card-cvv-field-container");
        await expiryField.render("#card-expiry-field-container");

        cardPayBtn?.addEventListener("click", async () => {
          try {
            hideError();
            cardPayBtn.disabled = true;
            await cardField.submit({
              cardholderName: document.getElementById("card-holder-name")?.value || "",
            });
          } catch (err) {
            console.error("Card submit error:", err);
            alert("לא ניתן להשלים את תשלום הכרטיס.");
          } finally {
            cardPayBtn.disabled = false;
          }
        });
      } else {
        console.warn("Card fields are not eligible for this PayPal app/account.");
      }
    } else {
      console.warn("PayPal CardFields SDK not loaded");
    }

    payBtn?.addEventListener("click", async () => {
      if (!demoRadio?.checked || !currentInvestmentId) return;

      try {
        hideError();
        payBtn.disabled = true;
        const result = await confirmDemoPayment(currentInvestmentId);
        window.location.href = `/contract.html?contractId=${result.contractId}`;
      } catch (err) {
        console.error("Demo payment error:", err);
        showError(err.message || "שגיאה באישור תשלום דמו");
      } finally {
        payBtn.disabled = false;
      }
    });

    cardRadio?.addEventListener("change", togglePaymentMethodUI);
    paypalRadio?.addEventListener("change", togglePaymentMethodUI);
    demoRadio?.addEventListener("change", togglePaymentMethodUI);
    togglePaymentMethodUI();
  } catch (err) {
    console.error("Payment init error:", err);
    showError("שגיאה בטעינת התשלום");
  }
})();

