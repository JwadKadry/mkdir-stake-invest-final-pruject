const mongoose = require("mongoose");

const ContractSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    investmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Investment", default: null },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },

    amount: { type: Number, required: true },
    propertyValue: { type: Number, required: true },
    ownershipPercent: { type: Number, required: true }, // 0.02 = 2%

    status: { type: String, enum: ["DRAFT", "SIGNED"], default: "DRAFT" },

    signedAt: { type: Date },
    signedDate: { type: Date, default: null },
    signerName: { type: String },
    signerIp: { type: String },
    signerUserAgent: { type: String },
    signatureDataUrl: { type: String, default: null },

    pdfFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    pdfMimeType: { type: String, default: "application/pdf" },
    pdfSha256: { type: String, default: null },

    // אפשר להשאיר זמנית לתאימות לאחור
    pdfPath: { type: String, default: null },

    contractVersion: { type: String, default: "stake-il-v1" },
    contractSnapshotHtml: { type: String, default: "" },
    contractSnapshotText: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Contract", ContractSchema);

