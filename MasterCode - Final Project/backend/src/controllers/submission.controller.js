const mongoose = require("mongoose");
const Problem = require("../models/Problem");
const Submission = require("../models/Submission");
const User = require("../models/user");
const { LANGUAGE_ID_MAP, runTestSuite } = require("../services/judge0.service");

const ALLOWED_LANGUAGES = Object.keys(LANGUAGE_ID_MAP);

const validateSubmissionInput = ({ problemId, language, code }) => {
  if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
    return "Valid problemId is required";
  }

  if (
    !language ||
    typeof language !== "string" ||
    !ALLOWED_LANGUAGES.includes(language.toLowerCase().trim())
  ) {
    return `Language must be one of: ${ALLOWED_LANGUAGES.join(", ")}`;
  }

  if (!code || typeof code !== "string" || !code.trim()) {
    return "Code cannot be empty";
  }

  return null;
};

const runCode = async (req, res) => {
  try {
    const { problemId, language, code, customInput } = req.body;

    const validationError = validateSubmissionInput({
      problemId,
      language,
      code,
    });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const normalizedLanguage = language.toLowerCase().trim();

    let testCasesToRun;
    if (customInput !== undefined && customInput !== null) {
      testCasesToRun = [
        {
          input: String(customInput),
          output: null,
          isHidden: false,
        },
      ];
    } else {
      testCasesToRun = problem.visibleTestCases.map((tc) => ({
        input: tc.input,
        output: tc.output,
        isHidden: false,
      }));
    }

    const result = await runTestSuite({
      language: normalizedLanguage,
      sourceCode: code,
      testCases: testCasesToRun,
    });

    const formattedResults = result.testCaseResults.map((tcRes, idx) => ({
      ...tcRes,
      input: testCasesToRun[idx].input,
      expectedOutput: testCasesToRun[idx].output,
    }));

    return res.status(200).json({
      message: "Code executed",
      status: result.status,
      passedTestCases: result.passedTestCases,
      totalTestCases: result.totalTestCases,
      runtimeMs: result.runtimeMs,
      memoryKb: result.memoryKb,
      errorOutput: result.errorOutput,
      testCaseResults: formattedResults,
    });
  } catch (error) {
    console.error("RUN CODE ERROR:", error);
    return res.status(500).json({
      message: "Failed to run code",
      error: process.env.NODE_ENV !== "production" ? error.message : undefined,
    });
  }
};

const submitCode = async (req, res) => {
  try {
    const { problemId, language, code } = req.body;

    const validationError = validateSubmissionInput({
      problemId,
      language,
      code,
    });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const problem =
      await Problem.findById(problemId).select("+hiddenTestCases");
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const normalizedLanguage = language.toLowerCase().trim();

    const allTestCases = [
      ...problem.visibleTestCases.map((tc) => ({
        input: tc.input,
        output: tc.output,
        isHidden: false,
      })),
      ...(problem.hiddenTestCases || []).map((tc) => ({
        input: tc.input,
        output: tc.output,
        isHidden: true,
      })),
    ];

    const result = await runTestSuite({
      language: normalizedLanguage,
      sourceCode: code,
      testCases: allTestCases,
    });

    const submission = await Submission.create({
      userId: req.user._id,
      problemId: problem._id,
      language: normalizedLanguage,
      code,
      status: result.status,
      passedTestCases: result.passedTestCases,
      totalTestCases: result.totalTestCases,
      runtimeMs: result.runtimeMs,
      memoryKb: result.memoryKb,
      errorOutput: result.errorOutput,
      testCaseResults: result.testCaseResults,
    });

    if (result.status === "Accepted") {
      await User.updateOne(
        {
          _id: req.user._id,
          "solvedProblems.problemId": { $ne: problem._id },
        },
        {
          $push: {
            solvedProblems: {
              problemId: problem._id,
              solvedAt: new Date(),
              language: normalizedLanguage,
            },
          },
        },
      );
    }

    // Do not expose raw hidden test case stdout details if a hidden case failed
    const safeTestCaseResults = result.testCaseResults.map((tcRes, idx) => {
      if (tcRes.isHidden) {
        return {
          testCaseIndex: tcRes.testCaseIndex,
          isHidden: true,
          passed: tcRes.passed,
          statusDescription: tcRes.statusDescription,
          timeMs: tcRes.timeMs,
          memoryKb: tcRes.memoryKb,
        };
      }
      return {
        ...tcRes,
        input: allTestCases[idx].input,
        expectedOutput: allTestCases[idx].output,
      };
    });

    return res.status(201).json({
      message: "Submission evaluated",
      submission: {
        id: submission._id,
        problemId: submission.problemId,
        language: submission.language,
        status: submission.status,
        passedTestCases: submission.passedTestCases,
        totalTestCases: submission.totalTestCases,
        runtimeMs: submission.runtimeMs,
        memoryKb: submission.memoryKb,
        errorOutput: submission.errorOutput,
        createdAt: submission.createdAt,
        testCaseResults: safeTestCaseResults,
      },
    });
  } catch (error) {
    console.error("SUBMIT CODE ERROR:", error);
    return res.status(500).json({
      message: "Failed to submit code",
      error: process.env.NODE_ENV !== "production" ? error.message : undefined,
    });
  }
};

const getProblemSubmissions = async (req, res) => {
  try {
    const { problemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problemId" });
    }

    const submissions = await Submission.find({
      userId: req.user._id,
      problemId,
    })
      .select(
        "language status passedTestCases totalTestCases runtimeMs memoryKb code createdAt",
      )
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({ submissions });
  } catch (error) {
    console.error("GET SUBMISSIONS ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch submissions" });
  }
};

module.exports = {
  runCode,
  submitCode,
  getProblemSubmissions,
};
