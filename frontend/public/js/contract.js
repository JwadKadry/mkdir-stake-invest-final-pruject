let signaturePad = null;
let contractId = null;
let currentContract = null;

const el = (id) => document.getElementById(id);

function fmtILS(value) {
  return `₪ ${Number(value || 0).toLocaleString("he-IL")}`;
}

function showError(message) {
  const errorEl = el("error");
  if (!errorEl) return;
  errorEl.textContent = message || "";
  errorEl.style.display = message ? "block" : "none";
}

function hideError() {
  showError("");
}

function setMessage(message, isError = true) {
  const box = el("contractMessage");
  if (!box) return;
  box.textContent = message || "";
  box.style.color = isError ? "#b91c1c" : "#166534";
}

function showSignedBanner(message) {
  const banner = el("signedBanner");
  if (!banner) return;
  banner.textContent = message || "החוזה נחתם בהצלחה.";
  banner.style.display = "block";
}

function hideSignatureSectionAfterSuccess() {
  const signBox = el("signBox");
  if (signBox) signBox.style.display = "none";
}

function setContractText({ name, amount, ownershipPercent, propertyValue }) {
  const contractText = el("contractText");
  if (!contractText) return;

  const pct = `${(Number(ownershipPercent || 0) * 100).toFixed(2)}%`;

  contractText.textContent =
    `אני, ${name || "המשקיע/ה"}, מאשר/ת כי השקעתי סך של ${fmtILS(amount)} ` +
    `המהווים ${pct} משווי הנכס (${fmtILS(propertyValue)}).`;
}

function resizeSignatureCanvas() {
  const canvas = el("signatureCanvas");
  if (!canvas) return;

  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  const width = canvas.offsetWidth;
  const height = 220;

  canvas.width = width * ratio;
  canvas.height = height * ratio;

  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);

  if (signaturePad) {
    signaturePad.clear();
  }
}

function initSignaturePad() {
  const canvas = el("signatureCanvas");
  if (!canvas || typeof SignaturePad === "undefined") return;

  resizeSignatureCanvas();

  signaturePad = new SignaturePad(canvas, {
    minWidth: 1,
    maxWidth: 2.5,
    penColor: "#111827",
  });

  window.addEventListener("resize", resizeSignatureCanvas);

  el("clearSignatureBtn")?.addEventListener("click", () => {
    signaturePad?.clear();
  });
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
      hideSignatureSectionAfterSuccess();

      const signStatus = el("signStatus");
      if (signStatus) {
        signStatus.textContent = "החוזה כבר נחתם";
        signStatus.style.display = "block";
      }

      const signedText = data.signedDate
        ? `החוזה כבר נחתם בתאריך ${new Date(data.signedDate).toLocaleString("he-IL")}`
        : "החוזה כבר נחתם בהצלחה.";

      showSignedBanner(signedText);
      setMessage("החוזה כבר נחתם.", false);
    }

    hideError();
  } catch (err) {
    console.error("Contract load error:", err);
    showError(err.message || "שגיאה בטעינת החוזה");
  }
}

function updateSignButtonState() {
  const name = el("signerName")?.value?.trim();
  const agreed = el("agreeCheck")?.checked;
  const button = el("signBtn");

  if (!button) return;
  button.disabled = !(name && agreed);
}

async function signContract() {
  const name = el("signerName")?.value?.trim();
  const agreed = el("agreeCheck")?.checked;

  if (!name) {
    showError("יש להזין שם מלא");
    return;
  }

  if (!agreed) {
    showError("יש לאשר את תנאי ההשקעה");
    return;
  }

  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  const signBtn = el("signBtn");
  const signStatus = el("signStatus");

  try {
    hideError();
    setMessage("");

    if (signBtn) signBtn.disabled = true;

    const payload = {
      name,
      agreed: true,
    };

    if (signaturePad && !signaturePad.isEmpty()) {
      payload.signatureDataUrl = signaturePad.toDataURL("image/png");
    }

    const res = await fetch(`/api/contracts/${encodeURIComponent(contractId)}/sign`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data?.message || "שגיאה בחתימה");
    }

    currentContract = {
      ...(currentContract || {}),
      status: "SIGNED",
      signerName: name,
      signedDate: new Date().toISOString(),
      signatureDataUrl: payload.signatureDataUrl || null,
    };

    hideSignatureSectionAfterSuccess();

    if (signStatus) {
      signStatus.textContent = "החתימה נשמרה בהצלחה";
      signStatus.style.display = "block";
    }

    showSignedBanner(`ההסכם אושר בהצלחה בתאריך ${new Date().toLocaleString("he-IL")}`);
    setMessage("ההסכם אושר בהצלחה.", false);

    const targetPropertyId = data?.propertyId || currentContract?.propertyId;

    if (data?.pdfReady) {
      window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");

      if (targetPropertyId) {
        setTimeout(() => {
          window.location.href = `/property.html?id=${encodeURIComponent(targetPropertyId)}`;
        }, 1200);
      }
    } else {
      showError("ההסכם אושר, אבל יצירת ה-PDF נכשלה זמנית. נסה שוב להוריד בעוד רגע.");
      setMessage("ההסכם אושר בהצלחה. אפשר לנסות להוריד שוב מהכפתור הירוק.", false);
      if (signBtn) signBtn.disabled = false;
    }
  } catch (err) {
    console.error("Sign error:", err);
    showError(err.message || "שגיאה בחתימה");
    if (signBtn) signBtn.disabled = false;
  }
}

async function downloadContract() {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");
}

function goBackToProperty() {
  const propertyId = currentContract?.propertyId;
  if (!propertyId) {
    window.location.href = "/index.html";
    return;
  }

  window.location.href = `/property.html?id=${encodeURIComponent(propertyId)}`;
}

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  contractId = params.get("contractId");

  initSignaturePad();

  await loadContract();

  el("signerName")?.addEventListener("input", updateSignButtonState);
  el("agreeCheck")?.addEventListener("change", updateSignButtonState);
  el("signBtn")?.addEventListener("click", signContract);
  el("downloadBtn")?.addEventListener("click", downloadContract);
  el("backToPropertyBtn")?.addEventListener("click", goBackToProperty);
});

