const mongoose = require("mongoose");
const Contract = require("../models/Contract");
const Investment = require("../models/Investment");
const Property = require("../models/Property");
const PropertyMeta = require("../models/PropertyMeta");

async function createContractForInvestment(inv, userId, session) {
  const existing = await Contract.findOne({ investmentId: inv._id, userId }).session(session);
  if (existing) {
    return existing;
  }

  const property = await Property.findById(inv.propertyId).session(session).lean();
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

  const contract = new Contract({
    userId,
    investmentId: inv._id,
    propertyId: property._id,
    amount,
    propertyValue,
    ownershipPercent,
  });

  await contract.save({ session });
  return contract;
}

async function reservePropertyFunding({ propertyId, amount, session }) {
  const property = await Property.findById(propertyId).session(session);
  if (!property) {
    const error = new Error("Property not found");
    error.statusCode = 404;
    throw error;
  }

  let targetAmount = Number(property.targetAmount);
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    const meta = await PropertyMeta.findOne({ propertyId: String(property._id) }).session(session);
    const metaTargetAmount = Number(meta?.targetAmount);
    const computedTargetAmount = Number.isFinite(metaTargetAmount) && metaTargetAmount > 0
      ? metaTargetAmount
      : Math.round(Number(property.price || 0) * 1.2);

    if (Number.isFinite(computedTargetAmount) && computedTargetAmount > 0) {
      targetAmount = computedTargetAmount;
      property.targetAmount = computedTargetAmount;
      await property.save({ session });
    }
  }

  const currentInvestedAmount = Number(property.investedAmount || 0);

  if (Number.isFinite(targetAmount) && targetAmount > 0) {
    const remainingAmount = Math.max(0, targetAmount - currentInvestedAmount);

    if (remainingAmount <= 0) {
      const error = new Error("Property is fully funded");
      error.statusCode = 409;
      throw error;
    }

    if (amount > remainingAmount) {
      const error = new Error("Amount exceeds remaining capacity");
      error.statusCode = 409;
      error.remaining = remainingAmount;
      error.targetAmount = targetAmount;
      error.totalInvested = currentInvestedAmount;
      throw error;
    }

    const updatedProperty = await Property.findOneAndUpdate(
      { _id: propertyId, investedAmount: currentInvestedAmount },
      { $inc: { investedAmount: amount } },
      { new: true, session }
    );

    if (!updatedProperty) {
      const error = new Error("Property funding changed, please retry");
      error.statusCode = 409;
      throw error;
    }

    if (updatedProperty.targetAmount && updatedProperty.investedAmount >= updatedProperty.targetAmount) {
      updatedProperty.status = "funded";
      await updatedProperty.save({ session });
    }

    return updatedProperty;
  }

  return Property.findByIdAndUpdate(
    propertyId,
    { $inc: { investedAmount: amount } },
    { new: true, session }
  );
}

async function finalizeInvestmentPayment({
  investmentId,
  userId,
  paymentMethod = "card",
  paymentProvider = paymentMethod,
  paymentOrderId = null,
  isDemoPayment = false,
}) {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const investment = await Investment.findOne({ _id: investmentId, userId }).session(session);
    if (!investment) {
      const error = new Error("Investment not found");
      error.statusCode = 404;
      throw error;
    }

    const amount = Number(investment.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      const error = new Error("Invalid investment amount");
      error.statusCode = 400;
      throw error;
    }

    let updatedProperty = await Property.findById(investment.propertyId).session(session);
    if (!updatedProperty) {
      const error = new Error("Property not found");
      error.statusCode = 404;
      throw error;
    }

    if (investment.paymentStatus === "paid" && investment.status === "ACTIVE") {
      const contract = await createContractForInvestment(investment, userId, session);
      await session.commitTransaction();
      return { investment, contract, updatedProperty };
    }

    updatedProperty = await reservePropertyFunding({
      propertyId: investment.propertyId,
      amount,
      session,
    });

    investment.paymentMethod = paymentMethod;
    investment.paymentStatus = "paid";
    investment.paymentProvider = paymentProvider;
    investment.paymentOrderId = paymentOrderId;
    investment.paymentCapturedAt = new Date();
    investment.isDemoPayment = Boolean(isDemoPayment);
    investment.status = "ACTIVE";
    investment.paidAt = new Date();
    await investment.save({ session });

    const contract = await createContractForInvestment(investment, userId, session);

    await session.commitTransaction();
    return { investment, contract, updatedProperty };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  finalizeInvestmentPayment,
};
