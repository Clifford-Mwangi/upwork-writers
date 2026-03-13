const mongoose = require("mongoose");
require("dotenv").config();

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Job Schema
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
  locked: { type: Boolean, default: true }, // locked until payment approved
  assignedTo: { type: String, default: null }, // phone of user who bidded
  completed: { type: Boolean, default: false },
});

const Job = mongoose.model("Job", jobSchema);

// Random data helpers
const fields = [
  "Nursing",
  "Architecture",
  "Engineering",
  "IT",
  "Business",
  "Education",
  "Psychology",
  "Law",
  "Medicine",
  "Economics",
];
const topics = [
  "Impact of technology on daily life",
  "Sustainable architecture design",
  "Healthcare management practices",
  "Artificial intelligence in industry",
  "Climate change effects on cities",
  "Mental health awareness strategies",
  "Financial literacy among students",
  "Urban planning and transportation",
  "Ethical considerations in research",
  "Education methods in the 21st century",
];
const styles = ["APA", "MLA"];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomTitle() {
  return (
    topics[randomInt(0, topics.length - 1)] +
    " (" +
    fields[randomInt(0, fields.length - 1)] +
    ")"
  );
}

function randomDetails() {
  return (
    "Write a detailed academic paper on this topic in " +
    styles[randomInt(0, styles.length - 1)] +
    " style. Include relevant references and examples."
  );
}

// Generate 1000 jobs
async function generateJobs() {
  for (let i = 1; i <= 1000; i++) {
    const pages = randomInt(1, 5);
    const job = new Job({
      title: randomTitle(),
      field: fields[randomInt(0, fields.length - 1)],
      pages,
      price: pages * 700, // KSHS 700 per page
      style: styles[randomInt(0, styles.length - 1)],
      details: randomDetails(),
      batch: 1, // first batch
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
    });

    await job.save();
    if (i % 50 === 0) console.log(`${i} jobs created`);
  }

  console.log("✅ 1000 simulated jobs created successfully!");
  process.exit();
}

generateJobs();
