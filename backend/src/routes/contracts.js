const express = require("express");
const Contract = require("../models/Contract");
const User = require("../models/User");
const Property = require("../models/Property");
const requireAuth = require("../middlewares/requireAuth");
const { saveContractPdf } = require("../utils/contractPdfPuppeteer");
const fs = require("fs");
const path = require("path");

const router = express.Router();

// All routes require auth
router.use(requireAuth);

router.post("/debug/create-test-contract", async (req, res) => {
  try {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_DEBUG_CONTRACTS !== "true"
    ) {
      return res.status(404).json({ status: "ERROR", message: "Not found" });
    }

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const { propertyId, amount = 1 } = req.body || {};

    if (!propertyId) {
      return res.status(400).json({ status: "ERROR", message: "propertyId is required" });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ status: "ERROR", message: "Property not found" });
    }

    const propertyValue = Number(property.price || 0);
    const safeAmount = Number(amount || 1);
    const ownershipPercent =
      propertyValue > 0 ? safeAmount / propertyValue : 0;

    const contract = await Contract.create({
      userId,
      propertyId: property._id,
      investmentId: null,
      propertyTitle: `${property.type || "Property"} • ${property.city || ""}`.trim(),
      propertyCity: property.city || "",
      propertyImageUrl: Array.isArray(property.images) ? property.images[0] : property.image || "",
      amount: safeAmount,
      propertyValue,
      ownershipPercent,
      status: "DRAFT",
      signedDate: null,
      signatureDataUrl: null,
    });

    return res.json({
      status: "OK",
      contractId: String(contract._id),
      url: `/contract.html?contractId=${contract._id}`,
    });
  } catch (err) {
    console.error("[debugCreateTestContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: "Server error" });
  }
});

router.post("/qa/create-contract", async (req, res) => {
  try {
    console.log("[QA CREATE CONTRACT] req.user =", req.user);

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const isAdmin =
      req.user?.isAdmin === true ||
      req.user?.role === "admin" ||
      req.user?.role === "ADMIN" ||
      req.user?.admin === true;

    console.log("[QA CREATE CONTRACT] isAdmin =", isAdmin);

    if (!isAdmin) {
      return res.status(403).json({ status: "ERROR", message: "Forbidden" });
    }

    const { propertyId, amount = 1 } = req.body || {};
    if (!propertyId) {
      return res.status(400).json({ status: "ERROR", message: "propertyId is required" });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ status: "ERROR", message: "Property not found" });
    }

    const contract = await Contract.create({
      userId,
      propertyId: property._id,
      amount: Number(amount),
      propertyValue: Number(property.price || 0),
      ownershipPercent: Number(property.price || 0) > 0 ? Number(amount) / Number(property.price) : 0,
      status: "DRAFT",
      signedDate: null,
      signatureDataUrl: null,
    });

    return res.json({
      status: "OK",
      contractId: String(contract._id),
      url: `/contract.html?contractId=${contract._id}`,
    });
  } catch (err) {
    console.error("[qaCreateContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: "Server error" });
  }
});

// GET /api/contracts/:id
router.get("/:id", async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const { id } = req.params;
    const contract = await Contract.findOne({ _id: id, userId })
      .populate("propertyId", "title city imageUrl price")
      .populate("investmentId", "amount")
      .lean();

    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    const property = contract.propertyId || null;
    const propertyValue = Number(contract.propertyValue || property?.price || 0);
    const amount = Number(contract.amount || contract.investmentId?.amount || 0);
    const ownershipPercent = Number(contract.ownershipPercent || 0);

    return res.json({
      status: "OK",
      data: {
        id: contract._id.toString(),
        investmentId: contract.investmentId?._id?.toString() || null,
        propertyId: property?._id?.toString() || null,
        propertyTitle: property?.title || "",
        propertyCity: property?.city || "",
        propertyImageUrl: property?.imageUrl || "",
        amount,
        propertyValue,
        ownershipPercent,
        status: contract.status,
        signedAt: contract.signedAt,
        signedDate: contract.signedDate,
        signerName: contract.signerName,
        signatureDataUrl: contract.signatureDataUrl || null,
      },
    });
  } catch (err) {
    console.error("[getContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: "Server error" });
  }
});

// POST /api/contracts/:id/sign
router.post("/:id/sign", async (req, res) => {
  try {
    const { name, agreed } = req.body || {};
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const contract = await Contract.findOne({ _id: req.params.id, userId });
    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: "ERROR", message: "Signer name is required" });
    }

    if (agreed !== true) {
      return res.status(400).json({ status: "ERROR", message: "Agreement confirmation is required" });
    }

    contract.status = "SIGNED";
    contract.signedAt = new Date();
    contract.signedDate = new Date();
    contract.signerName = String(name).trim();
    contract.signerIp = req.ip;
    contract.signerUserAgent = req.headers["user-agent"];
    contract.signatureDataUrl = null;

    await contract.save();

    let pdfReady = false;

    try {
      const user = await User.findById(contract.userId).lean();
      const property = await Property.findById(contract.propertyId).lean();

      if (!property) {
        throw new Error("Property not found for contract");
      }

      const outDir = path.resolve(__dirname, "../../uploads/contracts");
      const { filePath, sha256 } = await saveContractPdf({
        contract,
        user,
        property,
        outDir,
      });

      contract.pdfPath = filePath;
      contract.pdfSha256 = sha256;
      await contract.save();
      pdfReady = true;
    } catch (pdfErr) {
      console.error("[signContract][pdf] Error:", pdfErr);
      // לא מפילים את כל החתימה בגלל PDF
    }

    return res.json({
      status: "OK",
      contractId: String(contract._id),
      propertyId: String(contract.propertyId),
      pdfReady,
      message: pdfReady
        ? "Contract signed successfully"
        : "Contract signed, but PDF generation failed",
    });
  } catch (err) {
    console.error("[signContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: "Server error" });
  }
});

// GET /api/contracts/:id/download
router.get("/:id/download", async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const contract = await Contract.findOne({ _id: req.params.id, userId });
    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    if (contract.status !== "SIGNED") {
      return res.status(400).json({ status: "ERROR", message: "Contract not signed yet" });
    }

    if (!contract.pdfPath) {
      const user = await User.findById(contract.userId).lean();
      const property = await Property.findById(contract.propertyId).lean();

      if (!property) {
        return res.status(500).json({ status: "ERROR", message: "Property not found for contract" });
      }

      const outDir = path.resolve(__dirname, "../../uploads/contracts");
      const { filePath, sha256 } = await saveContractPdf({
        contract,
        user,
        property,
        outDir,
      });

      contract.pdfPath = filePath;
      contract.pdfSha256 = sha256;
      await contract.save();
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="contract_${contract._id}.pdf"`
    );
    console.log("[download] contract._id =", String(contract._id));
    console.log("[download] contract.pdfPath =", contract.pdfPath);

    const resolvedPath = path.resolve(contract.pdfPath);
    console.log("[download] resolvedPath =", resolvedPath);
    console.log("[download] exists =", fs.existsSync(resolvedPath));

    if (!fs.existsSync(resolvedPath)) {
      return res.status(500).json({
        status: "ERROR",
        message: "PDF file missing on server",
        pdfPath: contract.pdfPath,
        resolvedPath,
      });
    }

    return res.sendFile(resolvedPath);
  } catch (err) {
    console.error("[downloadContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: "Server error" });
  }
});

module.exports = router;

