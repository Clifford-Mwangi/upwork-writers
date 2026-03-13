// createAdmin.js
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const MONGO_URI = process.env.MONGO_URI;

async function createAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      console.log("Admin already exists:", existingAdmin.phone);
      process.exit();
    }

    const name = "BOSSMAN Admin"; // Change as you like
    const phone = "254757775684"; // Change to your admin phone
    const password = "Phenomenon05"; // Change to a secure password
    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = new User({
      name,
      phone,
      password: hashedPassword,
      role: "admin",
    });

    await admin.save();
    console.log("✅ Admin created successfully!");
    console.log("Phone:", phone);
    console.log("Password:", password);

    process.exit();
  } catch (err) {
    console.error("Failed to create admin:", err);
    process.exit(1);
  }
}

createAdmin();
