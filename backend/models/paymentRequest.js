const mongoose = require("mongoose");

const paymentRequestSchema = new mongoose.Schema({
  userPhone: { type: String, required: true },
  mpesaMessage: { type: String, required: true },
  batchSize: { type: Number, default: 10 },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("PaymentRequest", paymentRequestSchema);
