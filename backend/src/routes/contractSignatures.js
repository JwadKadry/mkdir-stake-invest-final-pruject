const express = require("express");
const path = require("path");
const Contract = require("../models/Contract");
const User = require("../models/User");
const Property = require("../models/Property");
const requireAuth = require("../middlewares/requireAuth");
const { saveContractPdf } = require("../utils/contractPdfPuppeteer");

const router = express.Router();

router.use(requireAuth);

router.post("/:contractId/sign", async (req, res) => {
  try {
    const { contractId } = req.params;
    const { signatureDataUrl, name } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!signatureDataUrl && !name) {
      return res.status(400).json({ error: "signatureDataUrl or name is required" });
    }

    const contract = await Contract.findOne({ _id: contractId, userId });
    if (!contract) {
      return res.status(404).json({ error: "Contract not found" });
    }

    if (signatureDataUrl) {
      contract.signatureDataUrl = signatureDataUrl;
    }

    if (name && String(name).trim()) {
      contract.signerName = String(name).trim();
    }

    contract.signedAt = new Date();
    contract.signedDate = contract.signedAt;
    contract.status = "SIGNED";
    contract.signerIp = req.ip;
    contract.signerUserAgent = req.headers["user-agent"];

    const user = await User.findById(contract.userId).lean();
    const property = await Property.findById(contract.propertyId).lean();
    if (!property) {
      await contract.save();
      return res.json({
        success: true,
        contractId: contract._id,
        signedDate: contract.signedDate,
        propertyId: String(contract.propertyId),
        pdfGenerated: false,
        warning: "Property not found for PDF generation",
      });
    }

    try {
      const outDir = path.resolve(__dirname, "../../uploads/contracts");
      const { filePath, sha256 } = await saveContractPdf({
        contract,
        user,
        property,
        outDir,
      });

      contract.pdfPath = filePath;
      contract.pdfSha256 = sha256;
    } catch (pdfErr) {
      console.error("PDF generation error:", pdfErr);
    }

    await contract.save();

    return res.json({
      success: true,
      contractId: contract._id,
      signedDate: contract.signedDate,
      propertyId: String(contract.propertyId),
      pdfGenerated: Boolean(contract.pdfPath),
    });
  } catch (err) {
    console.error("Contract sign error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
