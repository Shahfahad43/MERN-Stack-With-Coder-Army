const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const User = require("../models/user");

const signToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

const sanitizeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  age: user.age,
  role: user.role,
  username: user.username,
  bio: user.bio,
  avatarUrl: user.avatarUrl,
  preferredLanguage: user.preferredLanguage,
  githubUrl: user.githubUrl,
  linkedinUrl: user.linkedinUrl,
  websiteUrl: user.websiteUrl,
  solvedCount: user.solvedProblems?.length || 0,
});

const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password, age } = req.body;

    if (
      !firstName ||
      !lastName ||
      !email ||
      !password ||
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "firstName, lastName, email, and password are required",
      });
    }

    const trimmedFirstName = validator.trim(firstName);
    const trimmedLastName = validator.trim(lastName);
    const normalizedEmail =
      validator.normalizeEmail(email) || validator.trim(email).toLowerCase();

    if (
      validator.isEmpty(trimmedFirstName) ||
      validator.isEmpty(trimmedLastName)
    ) {
      return res
        .status(400)
        .json({ message: "firstName and lastName cannot be empty" });
    }

    if (!validator.isEmail(normalizedEmail)) {
      return res
        .status(400)
        .json({ message: "Please provide a valid email address" });
    }

    if (
      !validator.isStrongPassword(password, {
        minLength: 8,
        minLowercase: 1,
        minUppercase: 0,
        minNumbers: 1,
        minSymbols: 0,
      })
    ) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include at least one number",
      });
    }

    let parsedAge;
    if (age !== undefined && age !== null && age !== "") {
      if (!validator.isInt(String(age), { min: 13, max: 120 })) {
        return res
          .status(400)
          .json({ message: "Age must be a valid integer between 13 and 120" });
      }
      parsedAge = Number(age);
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      email: normalizedEmail,
      password: hashedPassword,
      age: parsedAge,
      role: "user",
    });

    const token = signToken(user._id);
    res.cookie("token", token, getCookieOptions());

    return res.status(201).json({
      message: "Registered successfully",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Account with this email already exists" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Registration failed" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      !email ||
      !password ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const normalizedEmail =
      validator.normalizeEmail(email) || validator.trim(email).toLowerCase();

    if (!validator.isEmail(normalizedEmail)) {
      return res
        .status(400)
        .json({ message: "Please provide a valid email address" });
    }

    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password",
    );

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken(user._id);
    res.cookie("token", token, getCookieOptions());

    return res.status(200).json({
      message: "Logged in successfully",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed" });
  }
};

const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return res.status(200).json({ message: "Logged out successfully" });
};

const getMe = (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
};

module.exports = {
  register,
  login,
  logout,
  getMe,
};
