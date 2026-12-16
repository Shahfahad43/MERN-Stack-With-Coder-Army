const express = require("express");
const router = express.Router();
const userAuth = require("../controllers/userAuth");
const { deleteProblem } = require("../controllers/problem.admin.controller");

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

router.delete("/problems/:id", userAuth, requireAdmin, deleteProblem);

module.exports = router;
