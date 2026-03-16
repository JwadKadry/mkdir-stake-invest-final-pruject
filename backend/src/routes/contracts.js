const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Contract = require("../models/Contract");
const User = require("../models/User");
const Property = require("../models/Property");
const requireAuth = require("../middlewares/requireAuth");
const { buildContractPdfBufferFromHtml } = require("../utils/contractPdfPlaywright");
const {
  sendSignedContractNotification,
  sendSignedContractToUser,
} = require("../services/mailer");

const router = express.Router();

router.use(requireAuth);

function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

function buildDownloadableContractHtml(contract) {
  const html = contract.contractSnapshotHtml || "<p>לא נמצא נוסח חוזה שמור.</p>";

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>חוזה_${contract._id}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      direction: rtl;
      background: #ffffff;
      color: #111827;
      margin: 0;
      padding: 32px;
      line-height: 1.8;
    }
    .contract-wrap {
      max-width: 900px;
      margin: 0 auto;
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
    }
    .contract-appendix {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid #d1d5db;
    }
    .meta {
      margin-bottom: 24px;
      padding: 14px 16px;
      background: #f8fafc;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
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
    }
  </style>
</head>
<body>
  <div class="contract-wrap">
    <div class="meta">
      <p><strong>מזהה חוזה:</strong> ${String(contract._id)}</p>
      <p><strong>סטטוס:</strong> ${contract.status || ""}</p>
      <p><strong>תאריך חתימה:</strong> ${
        contract.signedDate ? new Date(contract.signedDate).toLocaleString("he-IL") : ""
      }</p>
      <p><strong>שם חותם:</strong> ${contract.signerName || ""}</p>
      <p><strong>IP:</strong> ${contract.signerIp || ""}</p>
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

function buildPrintableContractHtml(contract) {
  const html = contract.contractSnapshotHtml || "<p>לא נמצא נוסח חוזה שמור.</p>";

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>חוזה ${contract._id}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      direction: rtl;
      background: #f3f4f6;
      color: #111827;
      margin: 0;
      padding: 24px;
      line-height: 1.9;
    }

    .topbar {
      max-width: 960px;
      margin: 0 auto 16px;
      display: flex;
      gap: 12px;
      justify-content: flex-start;
      align-items: center;
      flex-wrap: wrap;
    }

    .topbar button {
      border: none;
      border-radius: 10px;
      padding: 12px 18px;
      font-size: 14px;
      cursor: pointer;
      background: #2563eb;
      color: white;
      font-weight: 700;
    }

    .topbar .secondary {
      background: #6b7280;
    }

    .contract-wrap {
      max-width: 960px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.08);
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

    @media print {
      body {
        background: white;
        padding: 0;
      }

      .topbar {
        display: none !important;
      }

      .contract-wrap {
        max-width: 100%;
        margin: 0;
        border-radius: 0;
        box-shadow: none;
        padding: 24px 32px;
      }
    }
  </style>
</head>
<body>
  <div class="topbar">
    <button onclick="window.print()">הדפס / שמור כ-PDF</button>
    <button class="secondary" onclick="window.close()">סגור</button>
  </div>

  <div class="contract-wrap">
    <div class="meta">
      <p><strong>מזהה חוזה:</strong> ${String(contract._id)}</p>
      <p><strong>סטטוס:</strong> ${contract.status || ""}</p>
      <p><strong>תאריך חתימה:</strong> ${
        contract.signedDate ? new Date(contract.signedDate).toLocaleString("he-IL") : ""
      }</p>
      <p><strong>שם חותם:</strong> ${contract.signerName || ""}</p>
      <p><strong>IP:</strong> ${contract.signerIp || ""}</p>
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

  const pdfBuffer = await buildContractPdfBufferFromHtml(contract);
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

    const responsePayload = {
      status: "OK",
      data: {
        id: String(contract._id),
        status: contract.status,
        signedDate: contract.signedDate,
        signerName: contract.signerName,
        signatureDataUrl: contract.signatureDataUrl || null,
        contractSnapshotHtml: contract.contractSnapshotHtml || "",
        contractSnapshotText: contract.contractSnapshotText || "",
      },
    };

    res.json(responsePayload);

    (async () => {
      try {
        const user = await User.findById(contract.userId).lean();
        const property = await Property.findById(contract.propertyId).lean();
        const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get("host")}`;
        const printableUrl = `${baseUrl}/api/contracts/${contract._id}/printable`;

        try {
          await sendSignedContractNotification({
            contract,
            user,
            property,
            printableUrl,
          });
        } catch (adminMailErr) {
          console.error("[contractSign] admin signed mail send failed:", adminMailErr);
        }

        try {
          await sendSignedContractToUser({
            contract,
            user,
            property,
            printableUrl,
          });
        } catch (userMailErr) {
          console.error("[contractSign] user signed mail send failed:", userMailErr);
        }
      } catch (bgErr) {
        console.error("[contractSign] background post-sign tasks failed:", bgErr);
      }
    })();
    return;
  } catch (err) {
    console.error("[signContract] Error:", err);
    return res.status(500).json({ status: "ERROR", message: err?.message || "Server error" });
  }
});

router.get("/:id/download-html", async (req, res) => {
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

    const html = buildDownloadableContractHtml(contract);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="contract_${contract._id}.html"`
    );

    return res.send(html);
  } catch (err) {
    console.error("[downloadContractHtml] Error:", err);
    return res.status(500).json({
      status: "ERROR",
      message: err?.message || "Server error",
    });
  }
});

router.get("/:id/printable", async (req, res) => {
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

    const html = buildPrintableContractHtml(contract);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(html);
  } catch (err) {
    console.error("[printableContract] Error:", err);
    return res.status(500).json({
      status: "ERROR",
      message: err?.message || "Server error",
    });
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

    const pdfBuffer = await buildContractPdfBufferFromHtml(contract);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="contract_${contract._id}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("[downloadContract] Error:", err);
    return res.status(500).json({
      status: "ERROR",
      message: err?.message || "Server error",
    });
  }
});

module.exports = router;

