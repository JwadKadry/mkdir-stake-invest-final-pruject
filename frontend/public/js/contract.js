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

const canvas = document.getElementById("signatureCanvas");
const clearBtn = document.getElementById("clearSignatureBtn");
const saveBtn = document.getElementById("saveSignatureBtn");
const messageEl = document.getElementById("contractMessage");
const signSection = document.querySelector(".contract-sign-section");

function setMessage(text, isError = true) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.style.color = isError ? "#b91c1c" : "#15803d";
}

function hideSignatureSectionAfterSuccess() {
  if (signSection) {
    signSection.style.display = "none";
  }
}

function showSignedBanner(text = "החוזה נחתם בהצלחה.") {
  const container = signSection?.parentElement;
  if (!container) return;

  let banner = container.querySelector(".contract-signed-banner");
  if (!banner) {
    banner = document.createElement("div");
    banner.className = "contract-signed-banner";
    container.appendChild(banner);
  }

  banner.textContent = text;
}

function resizeCanvas(canvasEl) {
  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  canvasEl.width = canvasEl.offsetWidth * ratio;
  canvasEl.height = canvasEl.offsetHeight * ratio;
  canvasEl.getContext("2d").scale(ratio, ratio);
}

let signaturePad;

function initSignaturePad() {
  if (!canvas || !window.SignaturePad) return;

  resizeCanvas(canvas);
  signaturePad = new window.SignaturePad(canvas, {
    minWidth: 1,
    maxWidth: 2.5,
    penColor: "#111827",
  });

  window.addEventListener("resize", () => {
    const hadSignature = signaturePad && !signaturePad.isEmpty();
    const oldData = hadSignature ? signaturePad.toData() : null;

    resizeCanvas(canvas);
    signaturePad.clear();

    if (oldData) {
      signaturePad.fromData(oldData);
    }
  });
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

      if (saveBtn) saveBtn.disabled = true;
      if (clearBtn) clearBtn.disabled = true;

      hideSignatureSectionAfterSuccess();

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

clearBtn?.addEventListener("click", () => {
  signaturePad?.clear();
  setMessage("");
});

saveBtn?.addEventListener("click", async () => {
  let saved = false;
  try {
    if (!contractId) {
      setMessage("חסר contractId");
      return;
    }

    if (!signaturePad || signaturePad.isEmpty()) {
      setMessage("יש לחתום לפני האישור.");
      return;
    }

    saveBtn.disabled = true;
    setMessage("");

    const signatureDataUrl = signaturePad.toDataURL("image/png");
    const name = el("signerName")?.value?.trim() || "";

    const res = await fetch(`/api/contracts/${contractId}/sign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ signatureDataUrl, name }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Failed to save signature");
    }

    const signBox = el("signBox");
    const signStatus = el("signStatus");
    if (signBox) signBox.style.display = "none";
    if (signStatus) {
      signStatus.textContent = "החתימה נשמרה בהצלחה";
      signStatus.style.display = "block";
    }

    saveBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;
    setMessage("החוזה נחתם בהצלחה.", false);
    showSignedBanner("החוזה נחתם בהצלחה.");
    hideSignatureSectionAfterSuccess();
    saved = true;
  } catch (err) {
    console.error("Save signature error:", err);
    setMessage("אירעה שגיאה בשמירת החתימה.");
  } finally {
    if (!saved) {
      saveBtn.disabled = false;
    }
  }
});

el("signBtn")?.addEventListener("click", async () => {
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
  const signBox = el("signBox");
  const signStatus = el("signStatus");

  try {
    hideError();
    setMessage("");
    if (signBtn) signBtn.disabled = true;

    const payload = { name };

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
      signatureDataUrl: payload.signatureDataUrl || currentContract?.signatureDataUrl || null,
    };

    if (signBox) signBox.style.display = "none";
    if (signStatus) {
      signStatus.textContent = "החתימה נשמרה בהצלחה";
      signStatus.style.display = "block";
    }

    hideSignatureSectionAfterSuccess();
    showSignedBanner(
      `החוזה נחתם בהצלחה בתאריך ${new Date().toLocaleString("he-IL")}`
    );
    setMessage("החוזה נחתם בהצלחה.", false);

    const targetPropertyId = data?.propertyId || currentContract?.propertyId;

    if (data?.pdfReady) {
      window.open(`/api/contracts/${encodeURIComponent(contractId)}/download`, "_blank");

      if (targetPropertyId) {
        setTimeout(() => {
          window.location.href = `/property.html?id=${encodeURIComponent(targetPropertyId)}`;
        }, 1200);
      }
    } else {
      showError("החוזה נחתם, אבל יצירת ה-PDF נכשלה זמנית. נסה שוב להוריד בעוד רגע.");
      setMessage("החוזה נחתם בהצלחה. אפשר לנסות להוריד שוב מהכפתור הירוק.", false);

      if (signBtn) signBtn.disabled = false;
    }
  } catch (err) {
    console.error("Sign error:", err);
    showError(err.message || "שגיאה בחתימה");
    if (signBtn) signBtn.disabled = false;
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

initSignaturePad();
loadContract();

