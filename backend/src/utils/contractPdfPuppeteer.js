const puppeteer = require("puppeteer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function contractHtml({ user, property, contract }) {
  const pct = (Number(contract.ownershipPercent || 0) * 100).toFixed(2);
  const amount = Number(contract.amount || 0).toLocaleString("he-IL");
  const value = Number(contract.propertyValue || 0).toLocaleString("he-IL");

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Arial, sans-serif; direction: rtl; }
    .box { width: 720px; margin: 40px auto; border: 1px solid #ddd; padding: 24px; border-radius: 12px; }
    h1 { margin: 0 0 16px; }
    .row { display:flex; justify-content:space-between; margin: 8px 0; }
    .muted { color:#666; font-size:12px; margin-top:16px; }
  </style>
</head>
<body>
  <div class="box">
    <h1>חוזה השקעה</h1>
    <div class="row"><div>שם משקיע:</div><div>${user?.name || user?.email || ""}</div></div>
    <div class="row"><div>מזהה חוזה:</div><div>${String(contract._id)}</div></div>
    <div class="row"><div>נכס:</div><div>${property?.title || ""} • ${property?.city || ""}</div></div>
    <div class="row"><div>שווי נכס:</div><div>₪ ${value}</div></div>
    <div class="row"><div>סכום השקעה:</div><div>₪ ${amount}</div></div>
    <div class="row"><div>אחוז בעלות:</div><div>${pct}%</div></div>
    <div class="row"><div>אושר אלקטרונית על ידי:</div><div>${contract?.signerName || user?.name || user?.email || ""}</div></div>
    <div class="row"><div>תאריך אישור:</div><div>${contract?.signedDate ? new Date(contract.signedDate).toLocaleString("he-IL") : ""}</div></div>

    <div class="muted">
      אני מאשר/ת כי ביצעתי השקעה בסכום המצוין לעיל ומסכים/ה לתנאי ההשקעה.
    </div>
  </div>
</body>
</html>`;
}

async function saveContractPdf({ contract, user, property, outDir }) {
  const html = contractHtml({ contract, user, property });

  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });

  const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });
  await browser.close();

  const sha256 = crypto.createHash("sha256").update(pdfBuffer).digest("hex");

  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `contract_${contract._id}.pdf`);
  fs.writeFileSync(filePath, pdfBuffer);

  return { filePath, sha256 };
}

module.exports = { saveContractPdf };

