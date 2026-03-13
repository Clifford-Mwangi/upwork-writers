const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema({
  title: String,
  field: String,
  pages: Number,
  price: Number,
  style: String, // APA or MLA (details only)
  details: String,
  batch: Number,
  createdAt: { type: Date, default: Date.now },
  deadline: Date,
  locked: { type: Boolean, default: true }, // locked until admin approves payment
  assignedTo: { type: String, default: null }, // phone of user who unlocked
  completed: { type: Boolean, default: false },
  unlockedBy: { type: String, default: null }, // phone of user who paid to unlock
});

module.exports = mongoose.model("Job", jobSchema);
