const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

function fmtIls(value) {
  return Number(value || 0).toLocaleString("he-IL");
}

function fmtPct(value) {
  return `${(Number(value || 0) * 100).toFixed(2)}%`;
}

function fmtDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("he-IL");
}

async function buildContractPdfBuffer({ contract, user, property }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: {
          Title: `contract_${contract._id}`,
          Author: "Stake Real Estate",
          Subject: "Signed investment contract",
        },
      });

      const fontPath = path.resolve(
        __dirname,
        "../assets/fonts/NotoSansHebrew-Regular.ttf"
      );

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      if (fs.existsSync(fontPath)) {
        doc.registerFont("Hebrew", fontPath);
        doc.font("Hebrew");
      }

      doc.fontSize(22).text("חוזה השקעה חתום", { align: "right" });
      doc.moveDown(1.5);
      doc.fontSize(12);

      doc.text(`מזהה חוזה: ${String(contract._id)}`, { align: "right" });
      doc.text(`שם חותם: ${contract?.signerName || user?.name || user?.email || ""}`, {
        align: "right",
      });
      doc.text(`אימייל חותם: ${user?.email || ""}`, { align: "right" });

      doc.moveDown();
      doc.text(`נכס: ${property?.title || ""} • ${property?.city || ""}`, {
        align: "right",
      });
      doc.text(`שווי נכס: ₪ ${fmtIls(contract.propertyValue)}`, { align: "right" });
      doc.text(`סכום השקעה: ₪ ${fmtIls(contract.amount)}`, { align: "right" });
      doc.text(`אחוז בעלות: ${fmtPct(contract.ownershipPercent)}`, {
        align: "right",
      });

      doc.moveDown();
      doc.text(`תאריך חתימה: ${fmtDate(contract.signedDate || contract.signedAt)}`, {
        align: "right",
      });
      doc.text(`כתובת IP: ${contract?.signerIp || ""}`, { align: "right" });
      doc.text(`דפדפן/מכשיר: ${contract?.signerUserAgent || ""}`, {
        align: "right",
      });

      doc.moveDown(1.5);
      doc.text(
        "אני מאשר/ת כי קראתי והסכמתי לתנאי ההשקעה, וכי החוזה אושר ונחתם אלקטרונית.",
        { align: "right" }
      );

      if (contract.signatureDataUrl?.startsWith("data:image")) {
        try {
          const base64 = contract.signatureDataUrl.split(",")[1];
          const imgBuffer = Buffer.from(base64, "base64");

          doc.moveDown(2);
          doc.text("חתימה דיגיטלית:", { align: "right", underline: true });
          doc.moveDown(0.5);

          const imageWidth = 220;
          const x = doc.page.width - doc.page.margins.right - imageWidth;

          doc.image(imgBuffer, x, doc.y, {
            fit: [imageWidth, 90],
          });
        } catch (imgErr) {
          console.error("[buildContractPdfBuffer] signature image error:", imgErr);
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  buildContractPdfBuffer,
};

