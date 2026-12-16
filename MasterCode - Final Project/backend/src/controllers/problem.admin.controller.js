const mongoose = require("mongoose");
const Problem = require("../models/Problem");
const Submission = require("../models/Submission");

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

    // Optional: remove submissions tied to this deleted problem
    await Submission.deleteMany({ problemId: deletedProblem._id });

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
  deleteProblem,
};
