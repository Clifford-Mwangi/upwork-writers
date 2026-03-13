const express = require("express");
const router = express.Router();
const PaymentRequest = require("../models/paymentRequest");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// --- MIDDLEWARE: ADMIN AUTH ---
function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Unauthorized" });

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== "admin")
      return res.status(403).json({ message: "Forbidden" });
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

// --- GET PAYMENT REQUESTS ---
router.get("/payment-requests", verifyAdmin, async (req, res) => {
  try {
    const requests = await PaymentRequest.find().sort({ createdAt: -1 });
    const formatted = requests.map((req) => ({
      _id: req._id,
      userPhone: req.userPhone,
      mpesaMessage: req.mpesaMessage,
      batchSize: req.batchSize || 0,
      status: req.status,
    }));
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch requests" });
  }
});

// --- PATCH APPROVE / REJECT ---
router.patch("/payment-requests/:id", verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected'

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  try {
    const request = await PaymentRequest.findById(id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    request.status = status;
    await request.save();

    // Optional: update user approval if approved
    if (status === "approved") {
      await User.updateOne({ phone: request.userPhone }, { approved: true });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to update request" });
  }
});

module.exports = router;
