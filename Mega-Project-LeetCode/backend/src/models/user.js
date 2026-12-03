const mongoose = require("mongoose");
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
      minLength: 3,
      maxLength: 20,
    },
    lastName: {
      type: String,
      // no required, no minLength — optional
      validate: {
        validator: (v) => !v || v.trim().length >= 3,
        message: "Last name, if provided, must be at least 3 characters",
      },
    },
    emailId: {
      type: String,
      required: true,
      immutable: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    age: {
      type: Number,
      // no required, no min — optional
      validate: {
        validator: (v) => v === undefined || v === null || v >= 6,
        message: "Age, if provided, must be at least 6",
      },
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    problemSolved: {
      type: [Schema.Types.ObjectId],
      ref: "problem",
      default: [],
    },
    password: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

const User = mongoose.model("users", userSchema);

module.exports = User;
