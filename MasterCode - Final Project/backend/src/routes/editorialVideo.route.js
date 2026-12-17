const express = require("express");
const router = express.Router();
const userAuth = require("../controllers/userAuth");
const {
  getEditorialVideo,
  upsertEditorialVideo,
  deleteEditorialVideo,
} = require("../controllers/editorialVideo.controller");

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

// Resolves to GET /video/problems/:problemId/editorial-video
router.get("/problems/:problemId/editorial-video", userAuth, getEditorialVideo);

// Resolves to PUT & DELETE /video/admin/problems/:problemId/editorial-video
router.put(
  "/admin/problems/:problemId/editorial-video",
  userAuth,
  requireAdmin,
  upsertEditorialVideo,
);
router.delete(
  "/admin/problems/:problemId/editorial-video",
  userAuth,
  requireAdmin,
  deleteEditorialVideo,
);

module.exports = router;
