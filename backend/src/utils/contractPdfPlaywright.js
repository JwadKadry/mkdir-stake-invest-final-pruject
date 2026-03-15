const { chromium } = require("playwright");

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildContractPdfHtml(contract) {
  const html = contract.contractSnapshotHtml || "<p>לא נמצא נוסח חוזה שמור.</p>";
  const signedAt = contract.signedDate
    ? new Date(contract.signedDate).toLocaleString("he-IL")
    : "";

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>חוזה ${escapeHtml(contract._id)}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      direction: rtl;
      color: #111827;
      background: #fff;
      margin: 0;
      padding: 32px;
      line-height: 1.9;
      font-size: 14px;
    }
    .wrap {
      max-width: 900px;
      margin: 0 auto;
    }
    .meta {
      margin-bottom: 24px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
    }
    h1, h2, h3 {
      margin-top: 22px;
      margin-bottom: 10px;
    }
    p {
      margin: 0 0 12px;
    }
    .contract-section {
      margin-top: 18px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .contract-appendix {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid #d1d5db;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .signature-box {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid #d1d5db;
    }
    .signature-box img {
      max-width: 260px;
      height: auto;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      background: #fff;
      display: block;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="meta">
      <p><strong>מזהה חוזה:</strong> ${escapeHtml(contract._id)}</p>
      <p><strong>סטטוס:</strong> ${escapeHtml(contract.status || "")}</p>
      <p><strong>תאריך חתימה:</strong> ${escapeHtml(signedAt)}</p>
      <p><strong>שם חותם:</strong> ${escapeHtml(contract.signerName || "")}</p>
      <p><strong>IP:</strong> ${escapeHtml(contract.signerIp || "")}</p>
    </div>

    ${html}

    ${
      contract.signatureDataUrl
        ? `
      <div class="signature-box">
        <h3>חתימה דיגיטלית</h3>
        <img src="${contract.signatureDataUrl}" alt="חתימה דיגיטלית" />
      </div>
    `
        : ""
    }
  </div>
</body>
</html>`;
}

async function buildContractPdfBufferFromHtml(contract) {
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(buildContractPdfHtml(contract), {
      waitUntil: "load",
    });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        right: "15mm",
        bottom: "20mm",
        left: "15mm",
      },
    });

    return pdfBuffer;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  buildContractPdfBufferFromHtml,
};
