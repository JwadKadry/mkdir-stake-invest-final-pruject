const PDFDocument = require("pdfkit");

function formatIls(value) {
  return Number(value || 0).toLocaleString("he-IL");
}

function formatPct(value) {
  return `${(Number(value || 0) * 100).toFixed(2)}%`;
}

function formatDate(value) {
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

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fontSize(20).text("חוזה השקעה", { align: "center" });
      doc.moveDown(1.5);

      doc.fontSize(12);
      doc.text(`מזהה חוזה: ${String(contract._id)}`);
      doc.text(`שם משקיע: ${contract?.signerName || user?.name || user?.email || ""}`);
      doc.text(`אימייל: ${user?.email || ""}`);
      doc.moveDown();

      doc.text(`נכס: ${property?.title || ""} • ${property?.city || ""}`);
      doc.text(`שווי נכס: ₪ ${formatIls(contract.propertyValue)}`);
      doc.text(`סכום השקעה: ₪ ${formatIls(contract.amount)}`);
      doc.text(`אחוז בעלות: ${formatPct(contract.ownershipPercent)}`);
      doc.moveDown();

      doc.text(`תאריך חתימה: ${formatDate(contract.signedDate || contract.signedAt)}`);
      doc.text(`IP חותם: ${contract?.signerIp || ""}`);
      doc.text(`User-Agent: ${contract?.signerUserAgent || ""}`);
      doc.moveDown(1.5);

      doc.text(
        "אני מאשר/ת כי קראתי והסכמתי לתנאי ההשקעה, וכי החוזה אושר אלקטרונית.",
        { align: "right" }
      );

      doc.moveDown(2);
      doc.text("חתימה אלקטרונית:", { underline: true });
      doc.text(contract?.signerName || user?.name || user?.email || "");

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  buildContractPdfBuffer,
};

