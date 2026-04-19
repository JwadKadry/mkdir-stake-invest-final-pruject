const express = require("express");
const Investment = require("../models/Investment");
const requireAuth = require("../middlewares/requireAuth");
const requireAdmin = require("../middlewares/requireAdmin");
const { finalizeInvestmentPayment } = require("../services/investmentPayment.service");

const router = express.Router();

router.use(requireAuth);

function emitPropertyInvestmentUpdated(io, updatedProperty) {
  if (!io || !updatedProperty?._id) return;

  const propertyId = String(updatedProperty._id);
  const investedAmount = Number(updatedProperty.investedAmount || 0);
  const targetAmount = Number(updatedProperty.targetAmount || 0);

  io.to(`property:${propertyId}`).emit("propertyInvestmentUpdated", {
    propertyId,
    investedAmount,
    targetAmount,
    remainingAmount: Math.max(0, targetAmount - investedAmount),
  });
}

async function getPayPalAccessToken() {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  const response = await fetch(`${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`PayPal token error: ${JSON.stringify(data)}`);
  }

  return data.access_token;
}

router.post("/create-order", async (req, res) => {
  try {
    const { investmentId, amount } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    if (!investmentId || !amount) {
      return res.status(400).json({ error: "investmentId and amount are required" });
    }

    const investment = await Investment.findOne({ _id: investmentId, userId });
    if (!investment) {
      return res.status(404).json({ error: "Investment not found" });
    }

    const accessToken = await getPayPalAccessToken();

    const response = await fetch(`${process.env.PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: investmentId,
            amount: {
              currency_code: "ILS",
              value: String(amount),
            },
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("PayPal create order error:", data);
      return res.status(500).json({ error: "PAYPAL_CREATE_ORDER_FAILED", details: data });
    }

    return res.json({ orderID: data.id });
  } catch (err) {
    console.error("create-order error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/capture-order", async (req, res) => {
  try {
    const { orderID, investmentId } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    if (!orderID || !investmentId) {
      return res.status(400).json({ error: "orderID and investmentId are required" });
    }

    const accessToken = await getPayPalAccessToken();

    const response = await fetch(
      `${process.env.PAYPAL_BASE_URL}/v2/checkout/orders/${orderID}/capture`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("PayPal capture error:", data);
      return res.status(500).json({ error: "PAYPAL_CAPTURE_FAILED", details: data });
    }

    if (data.status !== "COMPLETED") {
      return res.status(400).json({
        error: "PAYMENT_NOT_COMPLETED",
        details: data,
      });
    }

    const { investment, contract, updatedProperty } = await finalizeInvestmentPayment({
      investmentId,
      userId,
      paymentMethod: "paypal",
      paymentProvider: "paypal",
      paymentOrderId: orderID,
    });

    emitPropertyInvestmentUpdated(req.app.locals.io, updatedProperty);

    return res.json({
      success: true,
      capture: data,
      investmentId: investment._id,
      contractId: contract._id,
    });
  } catch (err) {
    console.error("capture-order error:", err);
    return res.status(err.statusCode || 500).json({
      error: err.statusCode === 404 ? "Investment not found" : "Internal server error",
    });
  }
});

router.post("/demo-confirm", requireAdmin, async (req, res) => {
  try {
    const { investmentId } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    if (!investmentId) {
      return res.status(400).json({ error: "investmentId is required" });
    }

    const investment = await Investment.findOne({ _id: investmentId, userId });
    if (!investment) {
      return res.status(404).json({ error: "Investment not found" });
    }

    const { investment: updatedInvestment, contract, updatedProperty } = await finalizeInvestmentPayment({
      investmentId,
      userId,
      paymentMethod: "demo",
      paymentProvider: "demo",
      paymentOrderId: `demo:${investmentId}`,
      isDemoPayment: true,
    });

    emitPropertyInvestmentUpdated(req.app.locals.io, updatedProperty);

    return res.json({
      success: true,
      investmentId: updatedInvestment._id,
      contractId: contract._id,
      isDemoPayment: true,
    });
  } catch (err) {
    console.error("demo-confirm error:", err);
    return res.status(err.statusCode || 500).json({
      error: err?.message || "Internal server error",
      remaining: err?.remaining,
      targetAmount: err?.targetAmount,
      totalInvested: err?.totalInvested,
    });
  }
});

module.exports = router;
