const Contract = require("../models/Contract");
const Investment = require("../models/Investment");
const Property = require("../models/Property");

async function createContractForInvestment(inv, userId) {
  const existing = await Contract.findOne({ investmentId: inv._id, userId });
  if (existing) {
    return existing;
  }

  const property = await Property.findById(inv.propertyId).lean();
  if (!property) {
    const error = new Error("Property not found for contract");
    error.statusCode = 500;
    throw error;
  }

  const propertyValue = Number(property.price);
  if (!Number.isFinite(propertyValue) || propertyValue <= 0) {
    const error = new Error("Invalid property value");
    error.statusCode = 500;
    throw error;
  }

  const amount = Number(inv.amount);
  const ownershipPercent = amount / propertyValue;

  return Contract.create({
    userId,
    investmentId: inv._id,
    propertyId: property._id,
    amount,
    propertyValue,
    ownershipPercent,
  });
}

async function finalizeInvestmentPayment({
  investmentId,
  userId,
  paymentMethod = "card",
  paymentProvider = paymentMethod,
  paymentOrderId = null,
}) {
  const investment = await Investment.findOne({ _id: investmentId, userId });
  if (!investment) {
    const error = new Error("Investment not found");
    error.statusCode = 404;
    throw error;
  }

  investment.paymentMethod = paymentMethod;
  investment.paymentStatus = "paid";
  investment.paymentProvider = paymentProvider;
  investment.paymentOrderId = paymentOrderId;
  investment.paymentCapturedAt = new Date();
  investment.status = "ACTIVE";
  investment.paidAt = new Date();
  await investment.save();

  const contract = await createContractForInvestment(investment, userId);

  return { investment, contract };
}

module.exports = {
  finalizeInvestmentPayment,
};
