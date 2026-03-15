const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Contract = require("../models/Contract");
const User = require("../models/User");
const Property = require("../models/Property");
const requireAuth = require("../middlewares/requireAuth");
const { buildContractPdfBuffer } = require("../utils/contractPdfPuppeteer");

const router = express.Router();

router.use(requireAuth);

function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

function isAdminUser(req) {
  return Boolean(
    req.user?.isAdmin ||
    req.user?.role === "admin" ||
    req.user?.role === "ADMIN"
  );
}

function getContractsBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "contractPdfs",
  });
}

async function loadContractContext(contract) {
  const user = await User.findById(contract.userId).lean();
  const property = await Property.findById(contract.propertyId).lean();

  if (!property) {
    throw new Error("Property not found for contract");
  }

  return { user, property };
}

async function uploadPdfBufferToGridFS({ contractId, pdfBuffer }) {
  const bucket = getContractsBucket();

  return new Promise((resolve, reject) => {
    const filename = `contract_${contractId}.pdf`;
    const uploadStream = bucket.openUploadStream(filename, {
      contentType: "application/pdf",
      metadata: {
        contractId: String(contractId),
        kind: "signed-contract",
      },
    });

    uploadStream.end(pdfBuffer);

    uploadStream.on("finish", () => {
      resolve(uploadStream.id);
    });

    uploadStream.on("error", reject);
  });
}

async function ensurePdfForContract(contract) {
  if (contract.pdfFileId) {
    return {
      mode: "gridfs",
      fileId: contract.pdfFileId,
    };
  }

  const { user, property } = await loadContractContext(contract);
  const pdfBuffer = await buildContractPdfBuffer({ contract, user, property });
  const sha256 = crypto.createHash("sha256").update(pdfBuffer).digest("hex");
  const fileId = await uploadPdfBufferToGridFS({
    contractId: contract._id,
    pdfBuffer,
  });

  contract.pdfFileId = fileId;
  contract.pdfSha256 = sha256;
  contract.pdfMimeType = "application/pdf";
  await contract.save();

  return {
    mode: "buffer",
    pdfBuffer,
    fileId,
  };
}

/**
 * Admin QA route: create a 0₪ contract without payment flow
 */
router.post("/qa/create-contract", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    if (!isAdminUser(req)) {
      return res.status(403).json({ status: "ERROR", message: "Forbidden" });
    }

    const { propertyId, amount = 0 } = req.body || {};

    if (!propertyId) {
      return res.status(400).json({ status: "ERROR", message: "propertyId is required" });
    }

    const property = await Property.findById(propertyId).lean();
    if (!property) {
      return res.status(404).json({ status: "ERROR", message: "Property not found" });
    }

    const propertyValue = Number(property.price || 0);
    const safeAmount = Math.max(0, Number(amount || 0));
    const ownershipPercent = propertyValue > 0 ? safeAmount / propertyValue : 0;

    const contract = await Contract.create({
      userId,
      investmentId: null,
      propertyId: property._id,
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
      message: "QA contract created successfully",
    });
  } catch (err) {
    console.error("[qaCreateContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: err?.message || "Server error" });
  }
});

// GET /api/contracts/:id
router.get("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const contract = await Contract.findOne({
      _id: req.params.id,
      userId,
    })
      .populate("propertyId", "title city imageUrl price")
      .populate("investmentId", "amount")
      .lean();

    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    const property = contract.propertyId || null;
    const user = await User.findById(contract.userId).lean();

    return res.json({
      status: "OK",
      data: {
        id: String(contract._id),
        investmentId: contract.investmentId?._id ? String(contract.investmentId._id) : null,
        propertyId: property?._id ? String(property._id) : null,
        propertyTitle: property?.title || "",
        propertyCity: property?.city || "",
        propertyImageUrl: property?.imageUrl || "",
        amount: Number(contract.amount || contract.investmentId?.amount || 0),
        propertyValue: Number(contract.propertyValue || property?.price || 0),
        ownershipPercent: Number(contract.ownershipPercent || 0),
        status: contract.status,
        signedAt: contract.signedAt,
        signedDate: contract.signedDate,
        signerName: contract.signerName,
        signatureDataUrl: contract.signatureDataUrl || null,
        pdfFileId: contract.pdfFileId ? String(contract.pdfFileId) : null,
        contractVersion: contract.contractVersion || "stake-il-v1",
        contractSnapshotHtml: contract.contractSnapshotHtml || "",
        contractSnapshotText: contract.contractSnapshotText || "",
        userEmail: user?.email || "",
        userDisplayName: user?.name || "",
      },
    });
  } catch (err) {
    console.error("[getContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: err?.message || "Server error" });
  }
});

// POST /api/contracts/:id/sign
router.post("/:id/sign", async (req, res) => {
  try {
    const {
      name,
      agreed,
      signatureDataUrl,
      contractSnapshotHtml,
      contractSnapshotText,
      contractVersion,
    } = req.body || {};
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const contract = await Contract.findOne({
      _id: req.params.id,
      userId,
    });

    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: "ERROR", message: "Signer name is required" });
    }

    if (agreed !== true) {
      return res.status(400).json({
        status: "ERROR",
        message: "Agreement confirmation is required",
      });
    }

    contract.status = "SIGNED";
    contract.signedAt = new Date();
    contract.signedDate = new Date();
    contract.signerName = String(name).trim();
    contract.signerIp = req.ip;
    contract.signerUserAgent = req.headers["user-agent"];
    contract.signatureDataUrl =
      signatureDataUrl && typeof signatureDataUrl === "string"
        ? signatureDataUrl
        : null;
    contract.contractVersion = contractVersion || "stake-il-v1";
    contract.contractSnapshotHtml =
      typeof contractSnapshotHtml === "string" ? contractSnapshotHtml : "";
    contract.contractSnapshotText =
      typeof contractSnapshotText === "string" ? contractSnapshotText : "";

    await contract.save();

    let pdfReady = false;
    try {
      await ensurePdfForContract(contract);
      pdfReady = true;
    } catch (pdfErr) {
      console.error("[signContract][pdf] Error:", pdfErr);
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
    return res.status(500).json({ status: "ERROR", message: err?.message || "Server error" });
  }
});

// GET /api/contracts/:id/download
router.get("/:id/download", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ status: "ERROR", message: "Unauthorized" });
    }

    const contract = await Contract.findOne({
      _id: req.params.id,
      userId,
    });

    if (!contract) {
      return res.status(404).json({ status: "ERROR", message: "Contract not found" });
    }

    if (contract.status !== "SIGNED") {
      return res.status(400).json({ status: "ERROR", message: "Contract not signed yet" });
    }

    const pdfResult = await ensurePdfForContract(contract);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="contract_${contract._id}.pdf"`
    );

    if (pdfResult.mode === "buffer") {
      return res.send(pdfResult.pdfBuffer);
    }

    const bucket = getContractsBucket();
    const downloadStream = bucket.openDownloadStream(
      new mongoose.Types.ObjectId(pdfResult.fileId)
    );

    downloadStream.on("error", (err) => {
      console.error("[downloadContract][gridfs] Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ status: "ERROR", message: "Failed to download PDF" });
      }
    });

    return downloadStream.pipe(res);
  } catch (err) {
    console.error("[downloadContract] Error details:", err);
    return res.status(500).json({
      status: "ERROR",
      message: err?.message || "Server error",
    });
  }
});

module.exports = router;

