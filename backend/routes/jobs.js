const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Job = require("../models/job");
const router = express.Router();

// Middleware to check JWT
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;
  if (!token)
    return res.status(401).json({ message: "No token, authorization denied" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: "Token is not valid" });
  }
}

// GET /titles - show jobs unlocked by user or available
router.get("/titles", authMiddleware, async (req, res) => {
  try {
    const jobs = await Job.find({
      $or: [
        { assignedTo: null }, // available jobs
        { assignedTo: req.user.phone }, // user's unlocked jobs
      ],
    }).select("title pages price batch assignedTo unlockedBy locked");
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /unlock/manual - unlock selected jobs for a user
router.post("/unlock/manual", authMiddleware, async (req, res) => {
  try {
    const { jobIds } = req.body;
    if (!jobIds || !Array.isArray(jobIds) || jobIds.length === 0)
      return res.status(400).json({ message: "No jobs selected" });

    // Check if user already has 10 active jobs
    const activeJobs = await Job.countDocuments({
      assignedTo: req.user.phone,
      completed: false,
    });
    if (activeJobs >= 10)
      return res.status(400).json({
        message:
          "You must complete your current batch before unlocking more jobs",
      });

    const jobs = await Job.find({ _id: { $in: jobIds }, assignedTo: null });
    if (jobs.length !== jobIds.length)
      return res
        .status(400)
        .json({ message: "Some jobs are already unlocked" });

    // Assign to user
    for (const job of jobs) {
      job.assignedTo = req.user.phone;
      job.unlockedBy = req.user.phone;
      job.locked = false;
      await job.save();
    }

    res.json({ success: true, message: `${jobs.length} jobs unlocked`, jobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit a completed job
router.post("/submit/:jobId", authMiddleware, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) return res.status(404).json({ message: "Job not found" });

    if (job.assignedTo !== req.user.phone)
      return res.status(403).json({ message: "Not your job" });

    if (job.completed)
      return res.status(400).json({ message: "Job already submitted" });

    // Mark as completed
    job.completed = true;

    await job.save();

    res.json({
      message: "Job submitted successfully",
      jobId: job._id,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/jobs/my-jobs
router.get("/my-jobs", authMiddleware, async (req, res) => {
  try {
    const jobs = await Job.find({ assignedTo: req.user.phone }).select(
      "title price batch completed pages style details field deadline",
    );
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADMIN: get all submitted jobs
router.get("/submissions", authMiddleware, async (req, res) => {
  try {
    // optional admin check
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const jobs = await Job.find({ completed: true }).select(
      "title assignedTo price batch pages completed",
    );

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
