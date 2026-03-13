const puppeteer = require("puppeteer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function contractHtml({ user, property, contract }) {
  const pct = (Number(contract.ownershipPercent || 0) * 100).toFixed(2);
  const amount = Number(contract.amount || 0).toLocaleString("he-IL");
  const value = Number(contract.propertyValue || 0).toLocaleString("he-IL");

  return `
    <!doctype html>
    <html lang="he" dir="rtl">
    <head>
      <meta charset="UTF-8" />
      <title>חוזה השקעה</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          direction: rtl;
          padding: 40px;
          line-height: 1.8;
          color: #111827;
        }
        h1 {
          text-align: center;
          margin-bottom: 24px;
        }
        .row {
          margin-bottom: 10px;
        }
        .label {
          font-weight: bold;
        }
        .box {
          margin-top: 24px;
          padding: 16px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: #f9fafb;
        }
      </style>
    </head>
    <body>
      <h1>חוזה השקעה</h1>

      <div class="row"><span class="label">שם משקיע:</span> ${user?.name || user?.email || ""}</div>
      <div class="row"><span class="label">מזהה חוזה:</span> ${String(contract._id)}</div>
      <div class="row"><span class="label">נכס:</span> ${property?.title || ""} • ${property?.city || ""}</div>
      <div class="row"><span class="label">שווי נכס:</span> ₪ ${value}</div>
      <div class="row"><span class="label">סכום השקעה:</span> ₪ ${amount}</div>
      <div class="row"><span class="label">אחוז בעלות:</span> ${pct}%</div>

      <div class="box">
        <div class="row"><span class="label">אושר אלקטרונית על ידי:</span> ${contract?.signerName || user?.name || user?.email || ""}</div>
        <div class="row"><span class="label">תאריך אישור:</span> ${
          contract?.signedDate ? new Date(contract.signedDate).toLocaleString("he-IL") : ""
        }</div>
      </div>

      <p style="margin-top:24px;">
        אני מאשר/ת כי ביצעתי השקעה בסכום המצוין לעיל ומסכים/ה לתנאי ההשקעה.
      </p>
    </body>
    </html>
  `;
}

async function buildContractPdfBuffer({ contract, user, property }) {
  const html = contractHtml({ contract, user, property });

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage"
      ],
    });
  } catch (err) {
    console.error("[buildContractPdfBuffer][launch] Failed to launch Puppeteer:", err);
    throw err;
  }

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    return await page.pdf({
      format: "A4",
      printBackground: true,
    });
  } catch (err) {
    console.error("[buildContractPdfBuffer][pdf] Failed to render PDF:", err);
    throw err;
  } finally {
    await browser.close();
  }
}

async function saveContractPdf({ contract, user, property, outDir }) {
  const pdfBuffer = await buildContractPdfBuffer({ contract, user, property });
  const sha256 = crypto.createHash("sha256").update(pdfBuffer).digest("hex");

  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `contract_${contract._id}.pdf`);
  fs.writeFileSync(filePath, pdfBuffer);

  return { filePath, sha256, pdfBuffer };
}

module.exports = {
  buildContractPdfBuffer,
  saveContractPdf,
};

