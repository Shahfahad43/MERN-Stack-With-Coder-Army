const mongoose = require("mongoose");
const Problem = require("../models/Problem");
const Submission = require("../models/Submission");
const User = require("../models/user");
const { LANGUAGE_ID_MAP, runTestSuite } = require("../services/judge0.service");

const ALLOWED_LANGUAGES = Object.keys(LANGUAGE_ID_MAP);

const resolveProblemId = (req) =>
  req.body?.problemId || req.params?.problemId || req.params?.id || null;

const resolveCustomInput = (req) => {
  if (req.body?.customInput !== undefined && req.body?.customInput !== null) {
    return String(req.body.customInput);
  }
  if (req.body?.input !== undefined && req.body?.input !== null) {
    return String(req.body.input);
  }
  if (req.body?.stdin !== undefined && req.body?.stdin !== null) {
    return String(req.body.stdin);
  }
  return null;
};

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

const buildExecutableSource = ({ language, code, problem }) => {
  const trimmedCode = code.trim();

  const hasEntryPoint =
    /process\.stdin|readFileSync\s*\(\s*0|readline|int\s+main\s*\(|public\s+static\s+void\s+main|if\s+__name__\s*==\s*['"]__main__['"]|input\s*\(/.test(
      trimmedCode,
    );

  if (hasEntryPoint) {
    return trimmedCode;
  }

  const driverMap = problem?.driverCode || problem?.runnerCode;
  if (driverMap && typeof driverMap === "object" && driverMap[language]) {
    return `${trimmedCode}\n\n${driverMap[language]}`;
  }

  return trimmedCode;
};

const formatVisibleTestCaseResult = (tcRes, testCaseItem) => ({
  ...tcRes,
  input: testCaseItem?.input ?? "",
  expectedOutput: testCaseItem?.output ?? "",
});

const runCode = async (req, res) => {
  try {
    const problemId = resolveProblemId(req);
    const { language, code } = req.body || {};
    const customInput = resolveCustomInput(req);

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
    const executableCode = buildExecutableSource({
      language: normalizedLanguage,
      code,
      problem,
    });

    const hasCustomInput = customInput !== null && customInput !== "";

    const testCasesToRun = hasCustomInput
      ? [
          {
            input: customInput,
            output: null,
            isHidden: false,
          },
        ]
      : (problem.visibleTestCases || []).map((tc) => ({
          input: tc.input,
          output: tc.output,
          isHidden: false,
        }));

    if (testCasesToRun.length === 0) {
      return res.status(400).json({
        message: "No test cases or custom input available to run",
      });
    }

    const result = await runTestSuite({
      language: normalizedLanguage,
      sourceCode: executableCode,
      testCases: testCasesToRun,
    });

    const formattedResults = (result.testCaseResults || []).map((tcRes, idx) =>
      formatVisibleTestCaseResult(tcRes, testCasesToRun[idx]),
    );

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
    const problemId = resolveProblemId(req);
    const { language, code } = req.body || {};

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
    const executableCode = buildExecutableSource({
      language: normalizedLanguage,
      code,
      problem,
    });

    const allTestCases = [
      ...(problem.visibleTestCases || []).map((tc) => ({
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

    if (allTestCases.length === 0) {
      return res.status(400).json({
        message: "Problem has no test cases configured",
      });
    }

    const result = await runTestSuite({
      language: normalizedLanguage,
      sourceCode: executableCode,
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

    const safeTestCaseResults = (result.testCaseResults || []).map(
      (tcRes, idx) => {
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
        return formatVisibleTestCaseResult(tcRes, allTestCases[idx]);
      },
    );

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
    const problemId = req.params?.problemId || req.params?.id;

    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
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
