const mongoose = require("mongoose");
const validator = require("validator");
const Problem = require("../models/Problem");

const ALLOWED_DIFFICULTIES = ["Easy", "Medium", "Hard"];
const ALLOWED_LANGUAGES = ["javascript", "python", "cpp", "java"];

const validateCodeTemplates = (templates, label) => {
  if (templates === undefined) return null;
  if (!Array.isArray(templates)) return `${label} must be an array`;

  for (const item of templates) {
    if (
      !item ||
      typeof item.language !== "string" ||
      !ALLOWED_LANGUAGES.includes(item.language.toLowerCase().trim()) ||
      typeof item.code !== "string" ||
      validator.isEmpty(item.code.trim())
    ) {
      return `Each entry in ${label} must include a valid language (${ALLOWED_LANGUAGES.join(", ")}) and non-empty code`;
    }
  }
  return null;
};

const validateTestCases = (cases, label, required = false) => {
  if (cases === undefined) {
    return required ? `${label} is required` : null;
  }
  if (!Array.isArray(cases) || (required && cases.length === 0)) {
    return `${label} must be a non-empty array`;
  }

  for (const tc of cases) {
    if (!tc || typeof tc.input !== "string" || typeof tc.output !== "string") {
      return `Each entry in ${label} must have string input and output fields`;
    }
  }
  return null;
};

const createProblem = async (req, res) => {
  try {
    const {
      title,
      description,
      difficulty,
      tags,
      constraints,
      starterCode,
      referenceSolution,
      visibleTestCases,
      hiddenTestCases,
      videoUrl,
    } = req.body;

    if (
      !title ||
      typeof title !== "string" ||
      validator.isEmpty(validator.trim(title))
    ) {
      return res.status(400).json({ message: "Title is required" });
    }

    if (
      !description ||
      typeof description !== "string" ||
      validator.isEmpty(validator.trim(description))
    ) {
      return res.status(400).json({ message: "Description is required" });
    }

    if (!difficulty || !ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return res
        .status(400)
        .json({ message: "Difficulty must be Easy, Medium, or Hard" });
    }

    if (
      videoUrl &&
      (typeof videoUrl !== "string" || !validator.isURL(videoUrl.trim()))
    ) {
      return res.status(400).json({ message: "videoUrl must be a valid URL" });
    }

    const starterError = validateCodeTemplates(starterCode, "starterCode");
    if (starterError) return res.status(400).json({ message: starterError });

    const solutionError = validateCodeTemplates(
      referenceSolution,
      "referenceSolution",
    );
    if (solutionError) return res.status(400).json({ message: solutionError });

    const visibleError = validateTestCases(
      visibleTestCases,
      "visibleTestCases",
      true,
    );
    if (visibleError) return res.status(400).json({ message: visibleError });

    const hiddenError = validateTestCases(
      hiddenTestCases,
      "hiddenTestCases",
      true,
    );
    if (hiddenError) return res.status(400).json({ message: hiddenError });

    const problem = await Problem.create({
      title: validator.trim(title),
      description,
      difficulty,
      tags: Array.isArray(tags) ? tags : [],
      constraints: Array.isArray(constraints)
        ? constraints.map((c) => String(c).trim()).filter(Boolean)
        : [],
      starterCode: starterCode || [],
      referenceSolution: referenceSolution || [],
      visibleTestCases,
      hiddenTestCases,
      videoUrl: videoUrl ? videoUrl.trim() : "",
      problemsCreator: req.user._id,
    });

    return res.status(201).json({
      message: "Problem created successfully",
      problem,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "A problem with this title already exists" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.log(error);
    return res.status(500).json({ message: "Failed to create problem" });
  }
};

const getAllProblems = async (req, res) => {
  try {
    const { difficulty, tag, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 30),
    );
    const skip = (page - 1) * limit;

    const filter = {};

    if (difficulty && ALLOWED_DIFFICULTIES.includes(difficulty)) {
      filter.difficulty = difficulty;
    }

    if (tag && typeof tag === "string") {
      filter.tags = tag.trim().toLowerCase();
    }

    if (search && typeof search === "string" && search.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: escapedSearch, $options: "i" };
    }

    const [problems, total] = await Promise.all([
      Problem.find(filter)
        .select("title slug difficulty tags videoUrl editorialVideo createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Problem.countDocuments(filter),
    ]);

    return res.status(200).json({
      problems,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET ALL PROBLEMS ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch problems" });
  }
};

const getProblemById = async (req, res) => {
  try {
    const { id } = req.params;

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { slug: id.toLowerCase() };
    const problem = await Problem.findOne(query).populate(
      "problemsCreator",
      "firstName lastName username",
    );

    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({ problem });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch problem" });
  }
};

const getProblemForAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const problem = await Problem.findById(id).select(
      "+hiddenTestCases +referenceSolution",
    );

    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({ problem });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch problem details" });
  }
};

const updateProblem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const problem = await Problem.findById(id).select(
      "+hiddenTestCases +referenceSolution",
    );
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const {
      title,
      description,
      difficulty,
      tags,
      constraints,
      starterCode,
      referenceSolution,
      visibleTestCases,
      hiddenTestCases,
      videoUrl,
    } = req.body;

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        validator.isEmpty(validator.trim(title))
      ) {
        return res.status(400).json({ message: "Title cannot be empty" });
      }
      problem.title = validator.trim(title);
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        validator.isEmpty(validator.trim(description))
      ) {
        return res.status(400).json({ message: "Description cannot be empty" });
      }
      problem.description = description;
    }

    if (difficulty !== undefined) {
      if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
        return res
          .status(400)
          .json({ message: "Difficulty must be Easy, Medium, or Hard" });
      }
      problem.difficulty = difficulty;
    }

    if (tags !== undefined) {
      problem.tags = Array.isArray(tags) ? tags : [];
    }

    if (constraints !== undefined) {
      problem.constraints = Array.isArray(constraints)
        ? constraints.map((c) => String(c).trim()).filter(Boolean)
        : [];
    }

    if (starterCode !== undefined) {
      const starterError = validateCodeTemplates(starterCode, "starterCode");
      if (starterError) return res.status(400).json({ message: starterError });
      problem.starterCode = starterCode;
    }

    if (referenceSolution !== undefined) {
      const solutionError = validateCodeTemplates(
        referenceSolution,
        "referenceSolution",
      );
      if (solutionError)
        return res.status(400).json({ message: solutionError });
      problem.referenceSolution = referenceSolution;
    }

    if (visibleTestCases !== undefined) {
      const visibleError = validateTestCases(
        visibleTestCases,
        "visibleTestCases",
        true,
      );
      if (visibleError) return res.status(400).json({ message: visibleError });
      problem.visibleTestCases = visibleTestCases;
    }

    if (hiddenTestCases !== undefined) {
      const hiddenError = validateTestCases(
        hiddenTestCases,
        "hiddenTestCases",
        true,
      );
      if (hiddenError) return res.status(400).json({ message: hiddenError });
      problem.hiddenTestCases = hiddenTestCases;
    }

    if (videoUrl !== undefined) {
      if (
        videoUrl !== "" &&
        (typeof videoUrl !== "string" || !validator.isURL(videoUrl.trim()))
      ) {
        return res
          .status(400)
          .json({ message: "videoUrl must be a valid URL" });
      }
      problem.videoUrl = videoUrl.trim();
    }

    await problem.save();

    return res.status(200).json({
      message: "Problem updated successfully",
      problem,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "A problem with this title already exists" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Failed to update problem" });
  }
};

const deleteProblem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const deleted = await Problem.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete problem" });
  }
};

module.exports = {
  createProblem,
  getAllProblems,
  getProblemById,
  getProblemForAdmin,
  updateProblem,
  deleteProblem,
};
