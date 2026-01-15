const params = new URLSearchParams(window.location.search);
const contractId = params.get("contractId");
let currentContract = null;

const el = (id) => document.getElementById(id);

function fmtILS(n) {
  return `${Number(n || 0).toLocaleString("he-IL")} ₪`;
}

function showError(msg) {
  const errorEl = el("error");
  if (!errorEl) return;
  errorEl.textContent = msg || "שגיאה";
  errorEl.style.display = "block";
}

function hideError() {
  const errorEl = el("error");
  if (!errorEl) return;
  errorEl.style.display = "none";
}

function updateSignButtonState() {
  const name = el("signerName")?.value?.trim();
  const agreed = el("agreeCheck")?.checked;
  const btn = el("signBtn");
  if (btn) btn.disabled = !(name && agreed);
}

function setContractText({ name, amount, ownershipPercent, propertyValue }) {
  const nameText = name || "__________";
  const pct = Number.isFinite(ownershipPercent) ? (ownershipPercent * 100).toFixed(2) : "0.00";
  el("contractText").textContent =
    `אני, ${nameText}, מאשר כי השקענו סך של ${fmtILS(amount)} המהווים ${pct}% משווי הנכס (${fmtILS(propertyValue)})`;
}

async function loadContract() {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  try {
    const res = await fetch(`/api/contracts/${encodeURIComponent(contractId)}`, {
      credentials: "include",
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(json?.message || "שגיאה בטעינת החוזה");
    }

    const data = json.data || {};
    currentContract = data;
    const amount = Number(data.amount || 0);
    const propertyValue = Number(data.propertyValue || 0);
    const ownershipPercent = Number(data.ownershipPercent || 0);

    el("propertyTitle").textContent = data.propertyTitle || "—";
    el("propertyCity").textContent = data.propertyCity || "—";
    el("amount").textContent = fmtILS(amount);
    el("propertyValue").textContent = fmtILS(propertyValue);
    el("ownershipPercent").textContent = `${(ownershipPercent * 100).toFixed(2)}%`;

    setContractText({
      name: data.signerName,
      amount,
      ownershipPercent,
      propertyValue,
    });

    if (data.status === "SIGNED") {
      const signBox = el("signBox");
      const signStatus = el("signStatus");
      if (signBox) signBox.style.display = "none";
      if (signStatus) {
        signStatus.textContent = "החוזה כבר נחתם";
        signStatus.style.display = "block";
      }
    }

    hideError();
  } catch (err) {
    console.error("Contract load error:", err);
    showError(err.message || "שגיאה בטעינת החוזה");
  }
}

el("signerName")?.addEventListener("input", () => {
  updateSignButtonState();
  setContractText({
    name: el("signerName")?.value?.trim(),
    amount: Number(currentContract?.amount || 0),
    ownershipPercent: Number(currentContract?.ownershipPercent || 0),
    propertyValue: Number(currentContract?.propertyValue || 0),
  });
});

el("agreeCheck")?.addEventListener("change", updateSignButtonState);

el("signBtn")?.addEventListener("click", async () => {
  const name = el("signerName")?.value?.trim();
  if (!name) {
    showError("יש להזין שם מלא");
    return;
  }

  try {
    const res = await fetch(`/api/contracts/${encodeURIComponent(contractId)}/sign`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || "שגיאה בחתימה");
    }

    const signBox = el("signBox");
    const signStatus = el("signStatus");
    if (signBox) signBox.style.display = "none";
    if (signStatus) {
      signStatus.textContent = "החתימה נשמרה בהצלחה";
      signStatus.style.display = "block";
    }

    const targetPropertyId = data?.propertyId || currentContract?.propertyId;
    if (contractId) {
      window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");
    }
    if (targetPropertyId) {
      setTimeout(() => {
        window.location.href = `/property.html?id=${encodeURIComponent(targetPropertyId)}`;
      }, 800);
    }
  } catch (err) {
    console.error("Sign error:", err);
    showError(err.message || "שגיאה בחתימה");
  }
});

el("downloadBtn")?.addEventListener("click", async () => {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }
  window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");
});

el("backToPropertyBtn")?.addEventListener("click", () => {
  const targetPropertyId = currentContract?.propertyId;
  if (targetPropertyId) {
    window.location.href = `/property.html?id=${encodeURIComponent(targetPropertyId)}`;
  }
});

loadContract();

