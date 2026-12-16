// controllers/problem.admin.controller.js
const mongoose = require("mongoose");
const Problem = require("../models/Problem");

const createProblem = async (req, res) => {
  try {
    const {
      title,
      description,
      difficulty,
      tags,
      starterCode,
      code,
      visibleTestCases,
      hiddenTestCases,
    } = req.body || {};

    if (
      !title ||
      !String(title).trim() ||
      !description ||
      !String(description).trim()
    ) {
      return res
        .status(400)
        .json({ message: "Title and description are required" });
    }

    const problem = await Problem.create({
      title: String(title).trim(),
      description: String(description).trim(),
      difficulty: difficulty || "Easy",
      tags: Array.isArray(tags) ? tags : [],
      starterCode: starterCode || {},
      code: code || {},
      visibleTestCases: Array.isArray(visibleTestCases) ? visibleTestCases : [],
      hiddenTestCases: Array.isArray(hiddenTestCases) ? hiddenTestCases : [],
      problemsCreator: req.user?._id || req.user?.id,
    });

    return res.status(201).json({
      message: "Problem created successfully",
      problem,
    });
  } catch (error) {
    console.error("CREATE PROBLEM ERROR:", error);
    return res.status(400).json({
      message: error.message || "Failed to create problem",
    });
  }
};

const deleteProblem = async (req, res) => {
  try {
    const problemId = req.params.id || req.params.problemId;
    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const deletedProblem = await Problem.findByIdAndDelete(problemId);
    if (!deletedProblem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({
      message: "Problem deleted successfully",
      deletedId: String(deletedProblem._id),
    });
  } catch (error) {
    console.error("DELETE PROBLEM ERROR:", error);
    return res.status(500).json({ message: "Failed to delete problem" });
  }
};

module.exports = {
  createProblem,
  deleteProblem,
};
