const express = require("express");
const {
  createProblem,
  getAllProblems,
  getProblemById,
  getProblemForAdmin,
  updateProblem,
  deleteProblem,
} = require("../controllers/problem.controller");
const authMiddleware = require("../middleware/auth.middleware");
const adminMiddleware = require("../middleware/admin.middleware");

const router = express.Router();

// Public / user routes
router.get("/", getAllProblems);
router.get("/admin/:id", authMiddleware, adminMiddleware, getProblemForAdmin);
router.get("/:id", getProblemById);

// Admin-only CRUD routes
router.post("/create", authMiddleware, adminMiddleware, createProblem);
router.patch("/:id", authMiddleware, adminMiddleware, updateProblem);
router.delete("/:id", authMiddleware, adminMiddleware, deleteProblem);

module.exports = router;
