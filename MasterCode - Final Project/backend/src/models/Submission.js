const mongoose = require("mongoose");

const testCaseResultSchema = new mongoose.Schema(
  {
    testCaseIndex: {
      type: Number,
      required: true,
    },
    isHidden: {
      type: Boolean,
      default: false,
    },
    passed: {
      type: Boolean,
      required: true,
    },
    statusId: {
      type: Number,
    },
    statusDescription: {
      type: String,
      trim: true,
      default: "",
    },
    stdout: {
      type: String,
      default: "",
    },
    stderr: {
      type: String,
      default: "",
    },
    compileOutput: {
      type: String,
      default: "",
    },
    timeMs: {
      type: Number,
      default: 0,
    },
    memoryKb: {
      type: Number,
      default: 0,
    },
  },
  { _id: false },
);

const submissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
      index: true,
    },
    language: {
      type: String,
      required: true,
      enum: ["javascript", "python", "cpp", "java"],
      lowercase: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: [
        "Pending",
        "Accepted",
        "Wrong Answer",
        "Time Limit Exceeded",
        "Compilation Error",
        "Runtime Error",
      ],
      default: "Pending",
    },
    passedTestCases: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalTestCases: {
      type: Number,
      required: true,
      min: 1,
    },
    runtimeMs: {
      type: Number,
      default: 0,
      min: 0,
    },
    memoryKb: {
      type: Number,
      default: 0,
      min: 0,
    },
    errorOutput: {
      type: String,
      default: "",
    },
    testCaseResults: {
      type: [testCaseResultSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

submissionSchema.index({ userId: 1, problemId: 1, createdAt: -1 });

module.exports = mongoose.model("Submission", submissionSchema);
