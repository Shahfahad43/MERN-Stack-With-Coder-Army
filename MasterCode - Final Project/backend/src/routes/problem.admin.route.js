// routes/problem.admin.route.js
const express = require("express");
const router = express.Router();
const userAuth = require("../controllers/userAuth");
const {
  createProblem,
  deleteProblem,
  getAdminProblemById,
  updateProblem,
} = require("../controllers/problem.admin.controller");

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

router.post("/problems", userAuth, requireAdmin, createProblem);
router.delete("/problems/:id", userAuth, requireAdmin, deleteProblem);
router.get("/problems/:id", userAuth, requireAdmin, getAdminProblemById);
router.put("/problems/:id", userAuth, requireAdmin, updateProblem);

module.exports = router;
