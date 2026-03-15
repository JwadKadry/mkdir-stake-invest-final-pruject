const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

function fmtIls(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function fmtPct(value) {
  return `${(Number(value || 0) * 100).toFixed(2)}%`;
}

function fmtDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-GB");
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
      }

      doc.font("Helvetica");
      doc.fontSize(22).text("Signed Investment Contract", { align: "center" });

      doc.moveDown(1.5);
      doc.fontSize(12);

      doc.text(`Contract ID: ${String(contract._id)}`);
      doc.text("Signer Name:");

      if (fs.existsSync(fontPath)) {
        doc.font("Hebrew").text(`${contract?.signerName || user?.name || user?.email || ""}`);
        doc.font("Helvetica");
      } else {
        doc.text(`${contract?.signerName || user?.name || user?.email || ""}`);
      }

      doc.text(`Signer Email: ${user?.email || ""}`);

      doc.moveDown();
      doc.text(`Property: ${property?.title || ""} • ${property?.city || ""}`);
      doc.text(`Property Value: ILS ${fmtIls(contract.propertyValue)}`);
      doc.text(`Investment Amount: ILS ${fmtIls(contract.amount)}`);
      doc.text(`Ownership Percent: ${fmtPct(contract.ownershipPercent)}`);

      doc.moveDown();
      doc.text(`Signed At: ${fmtDate(contract.signedDate || contract.signedAt)}`);
      doc.text(`Signer IP: ${contract?.signerIp || ""}`);
      doc.text(`User Agent: ${contract?.signerUserAgent || ""}`);

      doc.moveDown(1.5);
      doc.text(
        "The signer electronically approved the investment contract and accepted the investment terms."
      );

      if (contract.signatureDataUrl?.startsWith("data:image")) {
        try {
          const base64 = contract.signatureDataUrl.split(",")[1];
          const imgBuffer = Buffer.from(base64, "base64");

          doc.moveDown(2);
          doc.text("Digital Signature:", { underline: true });
          doc.moveDown(0.5);

          doc.image(imgBuffer, {
            fit: [220, 90],
            align: "left",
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

