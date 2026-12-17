const mongoose = require("mongoose");
const Problem = require("../models/Problem");

const getEditorialVideo = async (req, res) => {
  try {
    const problemId = req.params.problemId || req.params.id;
    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const problem = await Problem.findById(problemId).select(
      "title editorialVideo",
    );
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const video = problem.editorialVideo || {};
    const hasVideo = Boolean(video.videoUrl && String(video.videoUrl).trim());

    return res.status(200).json({
      problemId: String(problem._id),
      title: problem.title,
      hasVideo,
      editorialVideo: hasVideo ? video : null,
    });
  } catch (error) {
    console.error("GET EDITORIAL VIDEO ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch editorial video" });
  }
};

// Handles both Adding a new video and Replacing an existing video
const upsertEditorialVideo = async (req, res) => {
  try {
    const problemId = req.params.problemId || req.params.id;
    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const { videoUrl, publicId, title, durationSec, notes } = req.body || {};
    if (!videoUrl || !String(videoUrl).trim()) {
      return res.status(400).json({ message: "Video URL is required" });
    }

    const existing = await Problem.findById(problemId).select(
      "title editorialVideo",
    );
    if (!existing) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const isReplacing = Boolean(
      existing.editorialVideo &&
      existing.editorialVideo.videoUrl &&
      String(existing.editorialVideo.videoUrl).trim(),
    );

    const updatedVideo = {
      videoUrl: String(videoUrl).trim(),
      publicId: publicId ? String(publicId).trim() : "",
      title: title ? String(title).trim() : `${existing.title} — Editorial`,
      durationSec: Number.isFinite(Number(durationSec))
        ? Math.max(0, Number(durationSec))
        : 0,
      notes: notes ? String(notes).trim() : "",
      updatedAt: new Date(),
    };

    const updatedProblem = await Problem.findByIdAndUpdate(
      problemId,
      { $set: { editorialVideo: updatedVideo } },
      { new: true, runValidators: true },
    ).select("title editorialVideo");

    return res.status(200).json({
      message: isReplacing
        ? "Editorial video replaced successfully"
        : "Editorial video added successfully",
      replaced: isReplacing,
      editorialVideo: updatedProblem.editorialVideo,
    });
  } catch (error) {
    console.error("UPSERT EDITORIAL VIDEO ERROR:", error);
    return res.status(400).json({
      message: error.message || "Failed to save editorial video",
    });
  }
};

const deleteEditorialVideo = async (req, res) => {
  try {
    const problemId = req.params.problemId || req.params.id;
    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const emptyVideo = {
      videoUrl: "",
      publicId: "",
      title: "",
      durationSec: 0,
      notes: "",
      updatedAt: null,
    };

    const updatedProblem = await Problem.findByIdAndUpdate(
      problemId,
      { $set: { editorialVideo: emptyVideo } },
      { new: true },
    ).select("title editorialVideo");

    if (!updatedProblem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({
      message: "Editorial video deleted successfully",
      editorialVideo: null,
    });
  } catch (error) {
    console.error("DELETE EDITORIAL VIDEO ERROR:", error);
    return res
      .status(500)
      .json({ message: "Failed to delete editorial video" });
  }
};

module.exports = {
  getEditorialVideo,
  upsertEditorialVideo,
  deleteEditorialVideo,
};
