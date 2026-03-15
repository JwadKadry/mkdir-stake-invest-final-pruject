let signaturePad = null;
let contractId = null;
let currentContract = null;

const el = (id) => document.getElementById(id);

function fmtILS(value) {
  return `₪ ${Number(value || 0).toLocaleString("he-IL")}`;
}

function getCurrentContractSnapshot() {
  const contractTextEl = el("contractText");

  return {
    contractVersion: "stake-il-v1",
    contractSnapshotHtml: contractTextEl?.innerHTML || "",
    contractSnapshotText: contractTextEl?.innerText || "",
  };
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

function buildFullContractHtml({ contract, property }) {
  const liveName = el("signerName")?.value?.trim();
  const signerName =
    liveName ||
    contract?.signerName ||
    contract?.userDisplayName ||
    "";

  const userEmail = contract?.userEmail || "";
  const propertyTitle = property?.title || contract?.propertyTitle || "";
  const propertyCity = property?.city || contract?.propertyCity || "";
  const propertyId = property?.id || property?._id || contract?.propertyId || "";
  const propertyValue = fmtILS(contract?.propertyValue || 0);
  const amount = fmtILS(contract?.amount || 0);
  const ownershipPercent = `${(Number(contract?.ownershipPercent || 0) * 100).toFixed(2)}%`;
  const signedAt = contract?.signedDate
    ? new Date(contract.signedDate).toLocaleString("he-IL")
    : new Date().toLocaleString("he-IL");
  const contractId = contract?.id || contract?._id || "";

  return `
    <h2>הסכם השקעה ורכישת זכות כלכלית/חלק יחסי בנכס</h2>
    <p><strong>באמצעות פלטפורמת STAKE-IL</strong></p>

    <p>הסכם זה נערך ונחתם ביום <strong>${signedAt}</strong> בין:</p>

    <div class="contract-section">
      <h3>1. מפעילת הפלטפורמה</h3>
      <p>שם החברה: STAKE-IL REAL ESTATE TECHNOLOGY LTD.</p>
      <p>דוא"ל: support@stake-il.com</p>
      <p>להלן: "החברה" או "מפעילת הפלטפורמה"</p>
    </div>

    <div class="contract-section">
      <h3>2. המשקיע</h3>
      ${signerName ? `<p>שם מלא: <strong>${signerName}</strong></p>` : ""}
      ${userEmail ? `<p>דוא"ל: <strong>${userEmail}</strong></p>` : ""}
      <p>להלן: "המשקיע"</p>
    </div>

    <p>החברה והמשקיע ייקראו יחד להלן: "הצדדים".</p>

    <div class="contract-section">
      <h3>1. מבוא והצהרות כלליות</h3>
      <p>1.1 החברה מפעילה פלטפורמה דיגיטלית המאפשרת למשתמשים רשומים לעיין בהזדמנויות השקעה בנכסי נדל"ן, לבחון נתוני נכסים, לבצע השקעה דיגיטלית, לחתום על מסמכים באופן אלקטרוני ולעקוב אחר השקעותיהם באזור האישי.</p>
      <p>1.2 כל הזדמנות השקעה המוצגת בפלטפורמה עשויה להיות מובנית באמצעות נכס מוחזק ישירות, זכות חוזית, נאמנות, או באמצעות ישות ייעודית נפרדת (SPV) שתשמש להחזקת הזכויות בנכס המסוים, בהתאם למבנה העסקה כפי שיוצג בעמוד ההשקעה של אותו נכס.</p>
      <p>1.3 המשקיע מעוניין להשקיע סכום כספי בפרויקט/נכס המפורט בנספח א' להסכם זה, ולקבל בתמורה זכות כלכלית ו/או זכות חוזית ו/או זכות השתתפות בישות הייעודית, הכל בהתאם למבנה העסקה המפורט בפלטפורמה ובמסמכי העסקה.</p>
      <p>1.4 המשקיע מאשר כי קרא את כל פרטי ההשקעה, הבין כי אין מדובר בפיקדון בנקאי, וכי כל השקעה בנדל"ן או בזכות הקשורה בנדל"ן כרוכה בסיכונים, לרבות אפשרות להפסד מלא או חלקי של הכספים המושקעים.</p>
      <p>1.5 המבוא והנספחים להסכם זה מהווים חלק בלתי נפרד ממנו.</p>
    </div>

    <div class="contract-section">
      <h3>נספח א' – פרטי העסקה</h3>
      ${propertyTitle ? `<p>שם הנכס: <strong>${propertyTitle}</strong></p>` : ""}
      ${propertyId ? `<p>מספר נכס במערכת: <strong>${propertyId}</strong></p>` : ""}
      ${propertyCity ? `<p>כתובת / עיר: <strong>${propertyCity}</strong></p>` : ""}
      <p>שווי עסקה: <strong>${propertyValue}</strong></p>
      <p>סכום השקעת המשקיע: <strong>${amount}</strong></p>
      <p>החלק היחסי של המשקיע: <strong>${ownershipPercent}</strong></p>
      ${contractId ? `<p>מזהה עסקה: <strong>${contractId}</strong></p>` : ""}
      <p>תאריך ושעה: <strong>${signedAt}</strong></p>
      ${contract?.signerIp ? `<p>כתובת IP / מזהה מערכת: <strong>${contract.signerIp}</strong></p>` : ""}
    </div>
  `;
}

function setContractText({ contract, property }) {
  const contractText = el("contractText");
  if (!contractText) return;
  contractText.innerHTML = buildFullContractHtml({ contract, property });
}

function refreshContractPreview() {
  if (!currentContract) return;

  const contractTextEl = el("contractText");
  const liveName = el("signerName")?.value?.trim();

  const previewContract = {
    ...currentContract,
    signerName: liveName || currentContract.signerName || "",
  };

  if (contractTextEl && currentContract.status !== "SIGNED") {
    contractTextEl.innerHTML = buildFullContractHtml({
      contract: previewContract,
      property: {
        id: currentContract.propertyId,
        _id: currentContract.propertyId,
        title: currentContract.propertyTitle,
        city: currentContract.propertyCity,
      },
    });
  }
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

    const contractTextEl = el("contractText");

    if (contractTextEl) {
      if (data.contractSnapshotHtml && data.status === "SIGNED") {
        contractTextEl.innerHTML = data.contractSnapshotHtml;
      } else {
        contractTextEl.innerHTML = buildFullContractHtml({
          contract: data,
          property: {
            id: data.propertyId,
            _id: data.propertyId,
            title: data.propertyTitle,
            city: data.propertyCity,
          },
        });
      }
    }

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

    const snapshot = getCurrentContractSnapshot();
    payload.contractVersion = snapshot.contractVersion;
    payload.contractSnapshotHtml = snapshot.contractSnapshotHtml;
    payload.contractSnapshotText = snapshot.contractSnapshotText;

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
      contractVersion: payload.contractVersion,
      contractSnapshotHtml: payload.contractSnapshotHtml,
      contractSnapshotText: payload.contractSnapshotText,
    };

    const contractTextEl = el("contractText");
    if (contractTextEl) {
      contractTextEl.innerHTML =
        currentContract.contractSnapshotHtml ||
        buildFullContractHtml({
          contract: currentContract,
          property: {
            _id: currentContract?.propertyId,
            id: currentContract?.propertyId,
            title: currentContract?.propertyTitle,
            city: currentContract?.propertyCity,
          },
        });
    }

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

function printFullContract() {
  window.print();
}

function downloadFullContractHtml() {
  if (!contractId) {
    showError("שגיאה: מזהה חוזה חסר");
    return;
  }

  window.open(`/api/contracts/${encodeURIComponent(contractId)}/download-html`, "_blank");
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

  el("signerName")?.addEventListener("input", () => {
    updateSignButtonState();
    refreshContractPreview();
  });
  el("agreeCheck")?.addEventListener("change", updateSignButtonState);
  el("signBtn")?.addEventListener("click", signContract);
  el("downloadBtn")?.addEventListener("click", downloadContract);
  el("downloadHtmlBtn")?.addEventListener("click", downloadFullContractHtml);
  el("printContractBtn")?.addEventListener("click", printFullContract);
  el("backToPropertyBtn")?.addEventListener("click", goBackToProperty);
});

