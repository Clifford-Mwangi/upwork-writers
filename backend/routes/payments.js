const express = require("express");
const router = express.Router();
const PaymentRequest = require("../models/paymentRequest");
const authMiddleware = require("../middleware/auth"); // your existing JWT auth

// ----- SUBMIT A NEW PAYMENT REQUEST -----
router.post("/request", authMiddleware, async (req, res) => {
  try {
    const { mpesaMessage } = req.body;
    if (!mpesaMessage) {
      return res.status(400).json({ message: "MPESA message required" });
    }

    const request = new PaymentRequest({
      userPhone: req.user.phone,
      mpesaMessage,
      status: "pending",
      createdAt: new Date(),
    });

    await request.save();
    res.json({ message: "Payment submitted. Await approval.", request });
  } catch (err) {
    console.error("Error submitting payment request:", err);
    res.status(500).json({ message: "Failed to submit payment request." });
  }
});

// ----- ADMIN FETCHES ALL PAYMENT REQUESTS -----
router.get("/requests", authMiddleware, async (req, res) => {
  try {
    const requests = await PaymentRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error("Failed to load payment requests:", err);
    res.status(500).json({ message: "Failed to load payment requests" });
  }
});

// ----- ADMIN APPROVES PAYMENT -----
router.post("/approve", authMiddleware, async (req, res) => {
  try {
    const { paymentId } = req.body;

    if (!paymentId) {
      return res.status(400).json({ message: "Payment ID required" });
    }

    const payment = await PaymentRequest.findById(paymentId);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    payment.status = "approved";
    await payment.save();

    res.json({ message: "Payment approved successfully", success: true });
  } catch (err) {
    console.error("Approve error:", err);
    res.status(500).json({ message: "Failed to approve payment" });
  }
});

// ----- ADMIN REJECTS PAYMENT -----
router.post("/reject", authMiddleware, async (req, res) => {
  try {
    const { paymentId } = req.body;

    if (!paymentId) {
      return res.status(400).json({ message: "Payment ID required" });
    }

    const payment = await PaymentRequest.findById(paymentId);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    payment.status = "rejected";
    await payment.save();

    res.json({ message: "Payment rejected", success: true });
  } catch (err) {
    console.error("Reject error:", err);
    res.status(500).json({ message: "Failed to reject payment" });
  }
});

// ----- CHECK IF USER IS APPROVED TO UNLOCK JOBS -----
router.get("/status", authMiddleware, async (req, res) => {
  try {
    const approvedRequest = await PaymentRequest.findOne({
      userPhone: req.user.phone,
      status: "approved",
    });
    res.json({ approved: !!approvedRequest });
  } catch (err) {
    console.error("Error checking approval status:", err);
    res.status(500).json({ message: "Failed to load approval status." });
  }
});

module.exports = router;
