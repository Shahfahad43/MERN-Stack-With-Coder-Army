const mongoose = require("mongoose");
const validator = require("validator");

const testCaseSchema = new mongoose.Schema(
  {
    input: {
      type: String,
      required: true,
    },
    output: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const codeTemplateSchema = new mongoose.Schema(
  {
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
  },
  { _id: false },
);

const editorialVideoSchema = new mongoose.Schema(
  {
    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    publicId: {
      type: String,
      trim: true,
      default: "",
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
    durationSec: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false },
);

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      required: true,
      enum: ["Easy", "Medium", "Hard"],
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) =>
        Array.isArray(tags)
          ? [
              ...new Set(
                tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean),
              ),
            ]
          : [],
    },
    constraints: {
      type: [String],
      default: [],
    },
    starterCode: {
      type: [codeTemplateSchema],
      default: [],
    },
    referenceSolution: {
      type: [codeTemplateSchema],
      default: [],
      select: false,
    },
    visibleTestCases: {
      type: [testCaseSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one visible test case is required",
      },
    },
    hiddenTestCases: {
      type: [testCaseSchema],
      select: false,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one hidden test case is required",
      },
    },
    videoUrl: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (val) => !val || validator.isURL(val),
        message: "videoUrl must be a valid URL",
      },
    },
    editorialVideo: {
      type: editorialVideoSchema,
      default: () => ({}),
    },
    problemsCreator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

problemSchema.pre("validate", function () {
  if (this.isModified("title") && this.title) {
    this.slug = this.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }
});

module.exports = mongoose.model("Problem", problemSchema);
