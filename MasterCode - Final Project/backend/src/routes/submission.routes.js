const express = require("express");
const {
  runCode,
  submitCode,
  getProblemSubmissions,
} = require("../controllers/submission.controller");
const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/run/:id", authMiddleware, runCode);
router.post("/submit/:id", authMiddleware, submitCode);
router.get("/problem/:problemId", authMiddleware, getProblemSubmissions);

module.exports = router;
